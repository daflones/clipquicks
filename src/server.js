require('./env');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const {
  activeRevision,
  addAsset,
  addMessage,
  addRevision,
  createProject,
  getJob,
  getProject,
  listJobs,
  listProjects,
  recoverInterruptedJobs,
  setActiveRevision,
  setVoiceoverPath,
  touchContent,
  updateProject
} = require('./store');
const {interpretarMensagem} = require('./interpret');
const {interpretarConversa, transcribeAudio, analyzeNarrationContent, groqConfigured, textProvider, groupWordsIntoCues} = require('./ai/groq');
const {openRouterConfigured} = require('./ai/openrouter');
const {startPreviewRender, exportRoot, renderReadiness} = require('./renderQueue');
const {synthesizeDialogue, synthesizeNarration} = require('./voice');
const {listLocalMedia, probeMediaFile, safeResolveInside} = require('./localMedia');
const {calculateCost, catalog, DURATION_PRESETS} = require('./billing/costing');
const {advanceWorkflow, createWorkflow} = require('./workflow/contentWorkflow');
const {generateScript} = require('./workflow/contentPipeline');
const {
  deleteElevenLabsKey,
  getElevenLabsStatus,
  listElevenLabsVoices,
  setElevenLabsKey,
  validateElevenLabsKey
} = require('./settings/credentials');
const {generateMusic, generateSoundEffect} = require('./audio/elevenlabsAudio');
const {buildReadingGuide} = require('./studio/guide');
const {checkDivergence} = require('./studio/divergence');
const {buildCuePlan} = require('./studio/deixas');
const {buildPalavras, fromWhisperWords} = require('./studio/palavras');
const sidecar = require('./audio/sidecar');
const {listKnowledge, techniqueIndex} = require('./knowledge');
const {listReferences, resolveReference, ensureThumb, analyzeReference} = require('./references');

const app = express();
const port = Number(process.env.PORT || 4100);
const upload = multer({dest: path.resolve(__dirname, '..', 'jobs', 'uploads')});

const corsOrigins = String(process.env.CORS_ORIGINS || process.env.APP_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
// Sem lista configurada: desenvolvimento local aberto. Em produção defina a(s) origem(ns) do frontend.
app.use(cors({
  origin: corsOrigins.length
    ? (origin, callback) => callback(null, !origin || corsOrigins.includes(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
    : true
}));
app.use(express.json({limit: '8mb'}));
app.use('/exports', express.static(exportRoot(), {fallthrough: true, maxAge: '1h'}));
app.use('/generated', express.static(path.resolve(__dirname, '..', 'public', 'generated'), {maxAge: '1h'}));
app.use('/jobs', express.static(path.resolve(__dirname, '..', 'jobs'), {maxAge: '1h'}));

let plans = [
  {id: 'inicial', nome: 'Criador', preco: 49, periodo: 'mês', recomendado: false, quotas: {previas: 30, exportacoes: 12, narracao: 20}, beneficios: ['Prévias de 15 s', 'Exportação vertical e horizontal', 'Narração com voz configurável']},
  {id: 'profissional', nome: 'Profissional trimestral', preco: 1299.9, periodo: 'trimestre', recomendado: true, quotas: {previas: 180, exportacoes: 80, narracao: 140}, beneficios: ['Comparação A/B', 'Guias de estilo reutilizáveis', 'Fila prioritária de render']}
];

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function projectOr404(req, res) {
  const project = getProject(req.params.id);
  if (!project) res.status(404).json({error: 'Projeto não encontrado'});
  return project;
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'backclipquick',
    exportRoot: exportRoot(),
    destinationLabel: exportRoot().includes('exportação') ? 'pasta local exportação' : 'pasta interna do worker',
    engines: {
      remotion: '4.0.548',
      hyperframes: 'template autoral em avaliação; cartela implementada na composição Remotion nesta fatia',
      ffmpeg: 'disponível no PATH'
    },
    elevenlabsConfigured: getElevenLabsStatus().configured,
    elevenlabs: getElevenLabsStatus(),
    openrouterConfigured: openRouterConfigured(),
    groqConfigured: groqConfigured(),
    textProvider: textProvider(),
    transcriptionProvider: groqConfigured()
      ? 'groq-whisper'
      : (getElevenLabsStatus().configured && sidecar.sidecarAvailable() ? 'elevenlabs-scribe' : null),
    aiModels: {
      visao: process.env.OPENROUTER_VISION_MODEL || 'google/gemini-2.5-flash-lite',
      conversa: textProvider() === 'openrouter'
        ? (process.env.OPENROUTER_TEXT_MODEL || 'google/gemini-2.5-flash-lite')
        : (process.env.GROQ_TEXT_MODEL || 'qwen/qwen3.8-27b'),
      transcricao: groqConfigured() ? (process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3-turbo') : 'elevenlabs scribe_v1'
    },
    localVoice: process.platform === 'win32' ? 'Microsoft Maria Desktop quando instalada; Edge TTS neural é tentado antes' : 'Edge TTS neural quando disponível'
  });
});

app.get('/api/projects', (req, res) => {
  res.json({projects: listProjects()});
});

app.get('/api/catalog', (req, res) => res.json(catalog()));

app.post('/api/quotes', (req, res) => res.json({quote: calculateCost(req.body || {})}));

app.post('/api/projects', asyncRoute(async (req, res) => {
  const input = req.body || {};
  const preset = DURATION_PRESETS[input.durationPreset] || DURATION_PRESETS.motion_30;
  const quote = calculateCost(input);
  const workflow = createWorkflow(input);
  let project = createProject({...input, durationSeconds: preset.seconds, quote, workflow});
  addMessage(project.id, 'editor', 'Projeto criado. Estou transformando a ideia em roteiro, falas e direção de cena antes de gerar qualquer imagem.', {kind: 'system'});
  try {
    const script = await generateScript(project);
    let nextWorkflow = advanceWorkflow(project.workflow, 'voice-cast', {status: 'complete', eventType: 'script-generated'});
    nextWorkflow = advanceWorkflow(nextWorkflow, 'narration', {
      status: project.voiceMode === 'ai' ? 'in-progress' : 'waiting',
      eventType: project.voiceMode === 'ai' ? 'ready-for-ai-voice' : 'waiting-for-user-audio',
      message: project.voiceMode === 'ai' ? 'Escolha as vozes de cada personagem e gere a narração.' : 'Grave ou envie sua narração; ela será a referência de tempo da edição.'
    });
    project = updateProject(project.id, {script, workflow: nextWorkflow});
    addMessage(project.id, 'editor', `Roteiro criado com ${script.scenes.length} cenas e ${script.dialogue.length} fala(s). ${project.voiceMode === 'ai' ? 'Agora escolha as vozes dos personagens.' : 'Agora envie sua narração para sincronizar cortes e motion.'}`, {kind: 'script-generated'});
  } catch (error) {
    addMessage(project.id, 'editor', `O projeto foi salvo, mas o roteiro automático falhou: ${error.message}. Você pode tentar novamente no editor.`, {kind: 'warning'});
  }
  res.status(201).json({project: getProject(project.id)});
}));

app.post('/api/projects/:id/script', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  if (req.body?.briefing) {
    const novoBriefing = String(req.body.briefing).slice(0, 8000);
    if (novoBriefing !== String(project.briefing || '')) {
      updateProject(project.id, {briefing: novoBriefing});
      touchContent(project.id, 'briefing-editado');
    }
  }
  const current = getProject(project.id);
  const anterior = current.script;
  const script = await generateScript(current);
  const workflow = advanceWorkflow(current.workflow || createWorkflow(current), 'voice-cast', {status: 'complete', eventType: 'script-regenerated'});
  updateProject(project.id, {script, workflow});
  const entry = touchContent(project.id, 'roteiro-regenerado', {
    falasAntes: anterior?.dialogue?.length ?? null,
    falasDepois: script.dialogue.length,
    cenasAntes: anterior?.scenes?.length ?? null,
    cenasDepois: script.scenes.length
  });
  // Mensagem com delta explícito — o histórico nunca deve parecer deriva espontânea.
  const delta = anterior
    ? ` (antes: ${anterior.dialogue?.length || 0} falas em ${anterior.scenes?.length || 0} cenas — versão ${entry.contentVersion} do conteúdo; prévias anteriores ficam desatualizadas)`
    : '';
  addMessage(project.id, 'editor', `Roteiro reescrito a pedido: agora ${script.dialogue.length} falas em ${script.scenes.length} cenas${delta}.`, {kind: 'script-generated'});
  res.json({project: getProject(project.id), script});
}));

app.get('/api/local-media', asyncRoute(async (req, res) => {
  res.json(await listLocalMedia());
}));

app.post('/api/projects/:id/import-local', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  try {
    const file = safeResolveInside(String(req.body?.path || ''));
    const metadata = await probeMediaFile(file);
    const importedDir = path.resolve(__dirname, '..', 'public', 'imported');
    fs.mkdirSync(importedDir, {recursive: true});
    const importedName = `${project.id}-${Date.now()}${path.extname(file).toLowerCase()}`;
    const importedPath = path.join(importedDir, importedName);
    fs.copyFileSync(file, importedPath);
    const asset = addAsset(project.id, {
      role: String(req.body?.role || 'bruto'),
      origin: 'pasta-local-autorizada',
      path: file,
      publicPath: `imported/${importedName}`,
      bytes: fs.statSync(file).size,
      name: path.basename(file),
      metadata
    });
    addMessage(project.id, 'editor', `Arquivo “${path.basename(file)}” importado como referência/bruto com metadados verificados.`, {kind: 'asset-imported'});
    res.status(201).json({asset, project: getProject(project.id)});
  } catch (error) {
    res.status(400).json({error: error.message});
  }
}));

app.get('/api/projects/:id', (req, res) => {
  const project = projectOr404(req, res);
  if (project) res.json({project});
});

app.post('/api/projects/:id/messages', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const text = String(req.body?.text || '');
  if (!text.trim()) {
    res.status(400).json({error: 'Envie uma mensagem em português.'});
    return;
  }
  addMessage(project.id, 'user', text);
  const current = getProject(project.id);
  let interpretation;
  try {
    interpretation = await interpretarConversa(current, text);
  } catch (error) {
    interpretation = {...interpretarMensagem(current, text), provider: 'regras-locais', warning: `Groq indisponível: ${error.message}`};
  }

  if (interpretation.kind === 'activate-revision') {
    setActiveRevision(project.id, interpretation.revisionId);
    addMessage(project.id, 'editor', interpretation.reply, {kind: interpretation.kind});
    res.json({project: getProject(project.id), interpretation});
    return;
  }

  let revision = activeRevision(current);
  if (interpretation.kind === 'edit-proposal') {
    revision = addRevision(project.id, {
      changes: interpretation.proposal.changes,
      operations: interpretation.proposal.operations,
      note: interpretation.reply
    });
  }

  let job = null;
  if (interpretation.preview) {
    try {
      job = startPreviewRender(getProject(project.id), revision);
    } catch (error) {
      if (error.code === 'PIPELINE_FORA_DE_ORDEM') {
        addMessage(project.id, 'editor', error.message, {kind: 'pipeline-gate', faltando: error.faltando});
        res.status(200).json({project: getProject(project.id), interpretation: {...interpretation, blocked: true}, job: null});
        return;
      }
      throw error;
    }
    // Idempotência visível: quando já existe job ativo para o projeto, o chat
    // vincula o usuário ao job em curso em vez de fingir que uma nova produção
    // começou (bug: dois renders e mensagem "gerando" duplicada — audit BUG C).
    if (job.jaEmAndamento) {
      addMessage(project.id, 'editor', `Já existe um render em andamento para este projeto — estou acompanhando o mesmo job (${job.progress}%). Quando terminar, a prévia aparece no player.`, {
        kind: 'render-attached',
        revisionId: revision.id,
        jobId: job.id
      });
    } else {
      addMessage(project.id, 'editor', interpretation.reply, {
        kind: interpretation.kind,
        revisionId: revision.id,
        jobId: job.id,
        operations: interpretation.proposal?.operations || []
      });
    }
  } else {
    addMessage(project.id, 'editor', interpretation.reply, {kind: interpretation.kind});
  }

  res.status(202).json({project: getProject(project.id), interpretation, job});
}));

// Render direto com cadência rígida: roteiro + narração antes, sem passar pelo chat.
app.post('/api/projects/:id/render', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const revision = activeRevision(project);
  try {
    const job = startPreviewRender(getProject(project.id), revision);
    if (job.jaEmAndamento) {
      res.status(200).json({job, message: 'Já existe um render em andamento para este projeto — acompanhe o progresso.'});
      return;
    }
    addMessage(project.id, 'editor', 'Render iniciado pelo painel de produção. Acompanhe cada etapa ao vivo.', {kind: 'render-started', jobId: job.id, revisionId: revision.id});
    res.status(202).json({job});
  } catch (error) {
    if (error.code === 'PIPELINE_FORA_DE_ORDEM') {
      res.status(409).json({error: error.message, faltando: error.faltando});
      return;
    }
    throw error;
  }
}));

app.post('/api/projects/:id/revisions/:revisionId/accept', (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const updated = setActiveRevision(project.id, req.params.revisionId);
  if (!updated) {
    res.status(404).json({error: 'Revisão não encontrada'});
    return;
  }
  addMessage(project.id, 'editor', 'Versão aceita. Ela passou a ser a base das próximas alterações.', {kind: 'accepted', revisionId: req.params.revisionId});
  res.json({project: getProject(project.id)});
});

function scriptGate(project, res) {
  if (!project.script?.dialogue?.some((line) => String(line.text || '').trim())) {
    res.status(409).json({error: 'A narração só existe depois do roteiro: gere ou revise o roteiro com falas primeiro.'});
    return false;
  }
  return true;
}

// Persiste a tabela de palavras medida e devolve metadados para project.narration.
function savePalavras(project, palavras) {
  const dir = path.resolve(__dirname, '..', 'public', 'generated', project.id);
  fs.mkdirSync(dir, {recursive: true});
  const file = path.join(dir, 'palavras.json');
  fs.writeFileSync(file, JSON.stringify(palavras, null, 2));
  return {palavrasFile: file, wordCount: palavras.word_count || palavras.words?.length || 0, wordSource: palavras.source, lexical: palavras.lexical};
}

app.post('/api/projects/:id/narration', upload.single('audio'), asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  if (!scriptGate(project, res)) return;
  if (!req.file) {
    res.status(400).json({error: 'Envie um arquivo de áudio no campo audio.'});
    return;
  }
  const generatedDir = path.resolve(__dirname, '..', 'public', 'generated');
  fs.mkdirSync(generatedDir, {recursive: true});
  const ext = path.extname(req.file.originalname || '') || '.wav';
  const target = path.join(generatedDir, `${project.id}-upload${ext}`);
  fs.copyFileSync(req.file.path, target);
  fs.unlink(req.file.path, () => {});
  setVoiceoverPath(project.id, target, {source: 'upload', provider: 'customer-voice', originalName: req.file.originalname});
    touchContent(project.id, 'narracao-enviada');
  let transcript = null;
  let analysis = null;
  let warning = null;
  let wordTiming = null;
  let divergence = null;
  const elevenReady = getElevenLabsStatus().configured;
  // Transcrição: Scribe (ElevenLabs, palavras medidas + texto real) vence;
  // Whisper (Groq) é o caminho alternativo quando há chave.
  if (elevenReady && sidecar.sidecarAvailable()) {
    try {
      const sessionDir = path.resolve(__dirname, '..', 'public', 'generated', project.id, 'sessao-audio');
      fs.mkdirSync(sessionDir, {recursive: true});
      const linesFile = path.join(sessionDir, 'falas.json');
      fs.writeFileSync(linesFile, JSON.stringify(project.script.dialogue, null, 2));
      const result = await sidecar.transcribeUpload({jobDir: sessionDir, audioFile: target, linesFile, execute: true});
      const palavrasFile = path.join(sessionDir, 'palavras.json');
      const palavras = fs.existsSync(palavrasFile) ? JSON.parse(fs.readFileSync(palavrasFile, 'utf8')) : null;
      if (palavras?.words?.length) {
        wordTiming = savePalavras(project, palavras);
        const whisperShape = palavras.words.map((w) => ({word: w.text, start: w.start, end: w.end}));
        transcript = {text: result.text || palavras.words.map((w) => w.text).join(' '), words: whisperShape, segments: groupWordsIntoCues(whisperShape)};
      }
    } catch (error) {
      warning = `Transcrição Scribe indisponível: ${error.message}`;
    }
  }
  if (!transcript && groqConfigured()) {
    try {
      transcript = await transcribeAudio(target);
      if (transcript.words?.length) {
        wordTiming = savePalavras(project, buildPalavras(fromWhisperWords(transcript.words), 'groq-whisper', project.script.dialogue));
      }
    } catch (error) {
      warning = `Transcrição Whisper indisponível: ${error.message}`;
    }
  }
  if (transcript?.text) {
    divergence = checkDivergence(project.script.dialogue, transcript.text);
    if (textProvider()) {
      try {
        analysis = await analyzeNarrationContent(transcript);
      } catch (error) {
        warning = warning || `Análise de conteúdo indisponível: ${error.message}`;
      }
    }
  }
  const trecho = transcript?.text ? ` Transcrição: “${transcript.text.slice(0, 150)}”.` : '';
  const latest = getProject(project.id);
  if (latest.workflow) {
    const workflow = advanceWorkflow(latest.workflow, 'timing', {status: transcript ? 'complete' : 'in-progress', eventType: 'narration-uploaded', detail: warning || ''});
    updateProject(project.id, {workflow, narration: {...latest.narration, transcript, analysis, warning, divergence, ...(wordTiming || {})}});
  }
  addMessage(project.id, 'editor', `Narração recebida, transcrita e vinculada ao projeto.${trecho} A próxima prévia sincroniza legendas e cortes com ela.`, {kind: 'narration'});
  res.status(201).json({ok: true, transcript, analysis, warning, divergence, wordTiming, project: getProject(project.id)});
}));

app.post('/api/projects/:id/narration/generate', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  if (!project.script?.dialogue?.length) {
    res.status(409).json({error: 'Gere ou revise o roteiro antes da narração.'});
    return;
  }
  const characters = project.script.characters.map((character) => ({
    ...character,
    voiceId: req.body?.voices?.[character.id] || character.voiceId || req.body?.voiceId || null
  }));
  if (getElevenLabsStatus().source === 'customer' && characters.length > 1 && characters.some((character) => !character.voiceId)) {
    res.status(400).json({error: 'Escolha uma voz ElevenLabs para cada personagem antes de gerar o diálogo.'});
    return;
  }
  const outDir = path.resolve(__dirname, '..', 'public', 'generated', project.id);
  fs.mkdirSync(outDir, {recursive: true});
  const elevenReady = getElevenLabsStatus().configured;
  const guide = buildReadingGuide({...project, script: {...project.script, characters}});

  // Caminho do estúdio: ElevenLabs with-timestamps por fala, com pausas dirigidas
  // e ledger anti-recobrança no motor Python. Sem ele, cai na cadeia legada.
  if (elevenReady && sidecar.sidecarAvailable()) {
    const sessionDir = path.join(outDir, 'sessao-audio');
    fs.mkdirSync(sessionDir, {recursive: true});
    const voiceOf = new Map(characters.map((c) => [c.id, c.voiceId]));
    const defaultVoice = characters.find((c) => c.voiceId)?.voiceId || process.env.ELEVENLABS_VOICE_ID;
    const lines = project.script.dialogue
      .filter((line) => String(line.text || '').trim())
      .map((line, index) => ({
        text: line.text,
        voice_id: voiceOf.get(line.speakerId) || defaultVoice,
        speaker_id: line.speakerId,
        pause_after_ms: guide.lines[index]?.pauseAfterMs ?? 240
      }));
    const linesFile = path.join(sessionDir, 'falas.json');
    fs.writeFileSync(linesFile, JSON.stringify(lines, null, 2));
    try {
      const result = await sidecar.ttsWords({jobDir: sessionDir, linesFile, voiceId: defaultVoice, execute: true});
      const master = path.join(sessionDir, 'sessao', 'voz_master.wav');
      if (result?.dry_run) throw new Error('motor retornou dry-run inesperado');
      if (!fs.existsSync(master)) throw new Error('motor não gravou a voz');
      const palavrasFile = path.join(sessionDir, 'palavras.json');
      const palavras = JSON.parse(fs.readFileSync(palavrasFile, 'utf8'));
      const wordTiming = savePalavras(project, palavras);
      setVoiceoverPath(project.id, master, {source: 'ai', provider: 'elevenlabs-with-timestamps', characters: characters.map(({id, name, voiceId}) => ({id, name, voiceId})), ...wordTiming});
    touchContent(project.id, 'narracao-gerada', {provider: 'elevenlabs-with-timestamps'});
      const latest = getProject(project.id);
      const workflow = advanceWorkflow(latest.workflow || createWorkflow(latest), 'timing', {status: 'complete', eventType: 'ai-narration-generated', detail: `${palavras.word_count} palavras medidas`});
      updateProject(project.id, {workflow, script: {...project.script, characters}, narration: {...latest.narration, ...wordTiming}});
      addMessage(project.id, 'editor', `Narração gerada com tempos por palavra (${palavras.word_count} palavras medidas). A edição corta sobre o áudio real.`, {kind: 'narration-generated'});
      res.status(201).json({provider: 'elevenlabs-with-timestamps', generated: true, words: palavras.word_count, lexical: palavras.lexical, project: getProject(project.id)});
      return;
    } catch (error) {
      addMessage(project.id, 'editor', `Motor de áudio com tempos indisponível (${error.message}); usando a cadeia padrão de voz.`, {kind: 'warning'});
    }
  }

  const result = await synthesizeDialogue({lines: project.script.dialogue, characters, outDir, baseName: `narracao-${Date.now()}`});
  setVoiceoverPath(project.id, result.file, {source: 'ai', provider: result.provider, characters: characters.map(({id, name, voiceId}) => ({id, name, voiceId}))});
    touchContent(project.id, 'narracao-gerada', {provider: result.provider});
  const latest = getProject(project.id);
  const workflow = advanceWorkflow(latest.workflow || createWorkflow(latest), 'timing', {status: 'in-progress', eventType: 'ai-narration-generated'});
  updateProject(project.id, {workflow, script: {...project.script, characters}});
  addMessage(project.id, 'editor', `Narração gerada com ${characters.length} voz(es). Agora vou medir pausas e construir a edição sobre o áudio real.`, {kind: 'narration-generated'});
  res.status(201).json({provider: result.provider, generated: true, warnings: result.warnings || [], project: getProject(project.id)});
}));

app.get('/api/projects/:id/reading-guide', (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const guide = project.readingGuide || buildReadingGuide(project);
  if (!project.readingGuide) updateProject(project.id, {readingGuide: guide});
  res.json({guide});
});

app.post('/api/projects/:id/reading-guide', (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  if (!project.script?.dialogue?.length) {
    res.status(409).json({error: 'O guia nasce do roteiro — gere as falas primeiro.'});
    return;
  }
  const guide = buildReadingGuide(project);
  updateProject(project.id, {readingGuide: guide});
  res.json({guide});
});

app.get('/api/projects/:id/cue-plan', (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  if (!project.cuePlan) {
    const palavrasFile = project.narration?.palavrasFile;
    if (!palavrasFile || !fs.existsSync(palavrasFile)) {
      res.status(409).json({error: 'O plano de deixas precisa das palavras medidas — produza a narração primeiro.'});
      return;
    }
    const palavras = JSON.parse(fs.readFileSync(palavrasFile, 'utf8'));
    const cuePlan = buildCuePlan(project, palavras, project.cuePlan || {});
    updateProject(project.id, {cuePlan});
  }
  res.json({cuePlan: getProject(project.id).cuePlan});
});

app.post('/api/projects/:id/cue-plan', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const palavrasFile = project.narration?.palavrasFile;
  if (!palavrasFile || !fs.existsSync(palavrasFile)) {
    res.status(409).json({error: 'O plano de deixas precisa das palavras medidas — produza a narração primeiro.'});
    return;
  }
  const palavras = JSON.parse(fs.readFileSync(palavrasFile, 'utf8'));
  const overrides = {cues: req.body?.cues, music: req.body?.music};
  const cuePlan = buildCuePlan(project, palavras, overrides);
  updateProject(project.id, {cuePlan});
  const invalid = cuePlan.cues.filter((cue) => cue.sfx && cue.valid_anchor === false);
  res.json({cuePlan, warnings: invalid.length ? [`${invalid.length} cue(s) com âncora fora da tabela de palavras foram ignorados.`] : []});
}));

app.get('/api/jobs/:id/package', (req, res) => {
  const job = getJob(req.params.id);
  if (!job) {
    res.status(404).json({error: 'Job não encontrado'});
    return;
  }
  const pacoteDir = path.resolve(__dirname, '..', 'jobs', job.id, 'audio', 'pacote');
  const files = fs.existsSync(pacoteDir)
    ? fs.readdirSync(pacoteDir).map((name) => ({name, url: `/jobs/${job.id}/audio/pacote/${name}`, bytes: fs.statSync(path.join(pacoteDir, name)).size}))
    : [];
  res.json({package: job.audioPackage || null, files});
});

app.get('/api/knowledge', (req, res) => {
  res.json({files: listKnowledge(), techniques: techniqueIndex().map((t) => t.heading)});
});

// ---- Referências de estilo (vídeos que o usuário escolhe como norte) ----

app.get('/api/references', asyncRoute(async (req, res) => {
  const items = await listReferences();
  const needsThumb = items.filter((item) => item.type !== 'audio' && !item.thumb).slice(0, 12);
  for (const item of needsThumb) {
    const ref = resolveReference(item.id);
    if (ref) item.thumb = await ensureThumb(ref.file, item.duration);
  }
  res.json({references: items.map((item) => ({...item, analysis: item.analysis ? {resumo: item.analysis.resumo, paleta: item.analysis.paleta, ritmo: item.analysis.ritmo, analyzedAt: item.analysis.analyzedAt} : null}))});
}));

app.post('/api/references/:id/analyze', asyncRoute(async (req, res) => {
  const ref = resolveReference(req.params.id);
  if (!ref) {
    res.status(404).json({error: 'Referência não encontrada nas pastas mapeadas.'});
    return;
  }
  const meta = await probeMediaFile(ref.file);
  const analysis = await analyzeReference(ref.file, meta);
  res.json({id: req.params.id, analysis});
}));

app.post('/api/projects/:id/references', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String).slice(0, 6) : [];
  const valid = ids.filter((id) => resolveReference(id));
  updateProject(project.id, {references: valid});
  res.json({project: getProject(project.id), attached: valid.length});
}));

app.post('/api/narration', asyncRoute(async (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) {
    res.status(400).json({error: 'Informe o texto da narração.'});
    return;
  }
  const outDir = path.resolve(__dirname, '..', 'public', 'generated');
  const result = await synthesizeNarration({text, outDir, baseName: `narracao-${Date.now()}`});
  res.status(result.generated ? 201 : 503).json({
    provider: result.provider,
    generated: result.generated,
    file: result.file,
    warnings: result.warnings || []
  });
}));

app.get('/api/settings/elevenlabs', (req, res) => res.json({elevenlabs: getElevenLabsStatus()}));

app.put('/api/settings/elevenlabs', asyncRoute(async (req, res) => {
  const apiKey = String(req.body?.apiKey || '').trim();
  const identity = await validateElevenLabsKey(apiKey);
  const status = setElevenLabsKey(apiKey, identity);
  res.json({elevenlabs: status, message: 'Chave validada e armazenada criptografada no backend.'});
}));

app.delete('/api/settings/elevenlabs', (req, res) => {
  res.json({elevenlabs: deleteElevenLabsKey()});
});

app.get('/api/settings/elevenlabs/voices', asyncRoute(async (req, res) => {
  res.json({voices: await listElevenLabsVoices()});
}));

// Ouça antes de escolher: proxy do preview oficial da voz, com cache em disco
// (não gasta créditos — é a amostra pública que a própria ElevenLabs serve).
app.get('/api/voices/:voiceId/preview', asyncRoute(async (req, res) => {
  const {previewVoice} = require('./voicesLibrary');
  res.json(await previewVoice(req.params.voiceId));
}));

// Biblioteca compartilhada: milhares de vozes da comunidade além das da conta.
app.get('/api/voices/library', asyncRoute(async (req, res) => {
  const {searchLibrary} = require('./voicesLibrary');
  res.json(await searchLibrary({
    search: String(req.query.search || ''),
    language: String(req.query.language || ''),
    gender: String(req.query.gender || ''),
    age: String(req.query.age || ''),
    accent: String(req.query.accent || ''),
    pageSize: Number(req.query.pageSize || 24)
  }));
}));

app.post('/api/projects/:id/audio/sfx', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const outDir = path.resolve(__dirname, '..', 'public', 'generated', project.id, 'sfx');
  const outFile = path.join(outDir, `efeito-${Date.now()}.mp3`);
  const result = await generateSoundEffect({prompt: req.body?.prompt, durationSeconds: req.body?.durationSeconds, loop: req.body?.loop, outFile});
  const asset = addAsset(project.id, {role: 'efeito-sonoro', origin: getElevenLabsStatus().source === 'customer' ? 'elevenlabs-byok' : 'elevenlabs-platform', path: result.file, bytes: result.bytes, name: path.basename(result.file), metadata: {provider: result.provider, durationSeconds: result.durationSeconds, characterCost: result.characterCost}});
  res.status(201).json({asset, usage: {provider: result.provider, characterCost: result.characterCost}});
}));

app.post('/api/projects/:id/audio/music', asyncRoute(async (req, res) => {
  const project = projectOr404(req, res);
  if (!project) return;
  const outDir = path.resolve(__dirname, '..', 'public', 'generated', project.id, 'music');
  const outFile = path.join(outDir, `trilha-${Date.now()}.mp3`);
  const result = await generateMusic({prompt: req.body?.prompt, durationSeconds: Math.min(project.durationSeconds || 30, Number(req.body?.durationSeconds || project.durationSeconds || 30)), outFile});
  const asset = addAsset(project.id, {role: 'trilha', origin: getElevenLabsStatus().source === 'customer' ? 'elevenlabs-byok' : 'elevenlabs-platform', path: result.file, bytes: result.bytes, name: path.basename(result.file), metadata: {provider: result.provider, durationSeconds: result.durationSeconds, characterCost: result.characterCost}});
  res.status(201).json({asset, usage: {provider: result.provider, characterCost: result.characterCost}});
}));

app.get('/api/jobs', (req, res) => {
  res.json({jobs: listJobs()});
});

app.get('/api/jobs/:id', (req, res) => {
  const job = getJob(req.params.id);
  if (!job) {
    res.status(404).json({error: 'Job não encontrado'});
    return;
  }
  res.json({job});
});

app.get('/api/plans', (req, res) => {
  res.json({plans});
});

app.put('/api/plans/:id', (req, res) => {
  const index = plans.findIndex((plan) => plan.id === req.params.id);
  if (index === -1) {
    res.status(404).json({error: 'Plano não encontrado'});
    return;
  }
  plans[index] = {...plans[index], ...req.body, id: plans[index].id, historico: [...(plans[index].historico || []), {at: new Date().toISOString(), before: plans[index]}]};
  res.json({plan: plans[index]});
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({error: error.message || 'Erro interno'});
});

app.listen(port, () => {
  const recuperados = recoverInterruptedJobs();
  if (recuperados) console.log(`${recuperados} job(s) interrompido(s) marcado(s) — não ficam em limbo.`);
  console.log(`ClipQuick worker ouvindo em http://localhost:${port}`);
  console.log(`Exportações em ${exportRoot()}`);
});
