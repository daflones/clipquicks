require('./env');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {createJob, updateJob, updateProject} = require('./store');
const {synthesizeNarration, run} = require('./voice');
const {buildCreativePlan, repairCreativePlan, critiqueRenderedVideo} = require('./ai/creativePlan');
const {transcribeAudio, analyzeNarrationContent, groqConfigured} = require('./ai/groq');
const {analyzeAudioEnvelope} = require('./audioEnvelope');
const {buildPalavras, fromWhisperWords} = require('./studio/palavras');
const {buildCuePlan} = require('./studio/deixas');
const {checkDivergence} = require('./studio/divergence');
const sidecar = require('./audio/sidecar');

const running = new Set();

// Etapas do pipeline com rótulos PT-BR — alimentam o painel de progresso ao
// vivo. Cada transição grava stageHistory com timestamp para a UI mostrar o
// que já foi feito, o que está acontecendo e quanto tempo levou.
const STAGES = {
  'na-fila': {label: 'Na fila', detail: 'Aguardando início do processamento'},
  'analisando-narracao': {label: 'Analisando narração', detail: 'Medindo palavras e verificando divergência com o roteiro'},
  'direcao-criativa-ia': {label: 'Direção criativa', detail: 'O diretor de IA estuda o material e monta o plano cena a cena'},
  'gerando-narracao': {label: 'Gerando narração', detail: 'Sintetizando voz com tempos medidos por palavra'},
  'plano-de-deixas': {label: 'Plano de deixas', detail: 'Posicionando cortes e efeitos nas palavras-âncora'},
  'renderizando': {label: 'Renderizando quadros', detail: 'Compondo o filme quadro a quadro'},
  'verificando': {label: 'Verificando arquivo', detail: 'Conferindo codec, dimensões, duração e áudio do MP4'},
  'critica-ia': {label: 'Crítica do diretor', detail: 'IA avalia o filme pronto e aponta correções'},
  'reparo-criativo': {label: 'Reparo criativo', detail: 'O diretor reescreve o plano endereçando cada correção da crítica'},
  'pacote-de-audio': {label: 'Pacote de áudio', detail: 'Mixando stems, legendas e manifesto de entrega'},
  'exportando': {label: 'Exportando', detail: 'Copiando o arquivo final para a pasta de exportação'},
  'concluido': {label: 'Concluído', detail: 'Prévia pronta para assistir'},
  'falhou': {label: 'Falhou', detail: 'Algo deu errado — veja o erro'},
  'interrompido': {label: 'Interrompido', detail: 'Render interrompido — pode ser retomado sem custo de IA'}
};

function stageInfo(status) {
  return STAGES[status] || {label: status, detail: ''};
}

function setStage(jobId, status, progress, extra = {}) {
  const {getJob} = require('./store');
  const current = getJob(jobId);
  const history = Array.isArray(current?.stageHistory) ? [...current.stageHistory] : [];
  if (!history.length || history[history.length - 1].stage !== status) {
    const info = stageInfo(status);
    history.push({stage: status, label: info.label, detail: info.detail, at: new Date().toISOString(), progress});
  }
  const info = stageInfo(status);
  updateJob(jobId, {status, progress, stageLabel: info.label, stageDetail: info.detail, stageHistory: history, ...extra});
}

function workspaceRoot() {
  return path.resolve(__dirname, '..', '..');
}

function exportRoot() {
  if (process.env.CLIPQUICK_EXPORT_DIR) return path.resolve(process.env.CLIPQUICK_EXPORT_DIR);
  const local = path.resolve(workspaceRoot(), 'exportação');
  if (fs.existsSync(local)) return local;
  return path.resolve(__dirname, '..', 'exports');
}

function safeSlug(text) {
  return String(text || 'clipquick')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'clipquick';
}

async function probeMedia(file) {
  const {stdout} = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  return JSON.parse(stdout);
}

function validateMp4(meta, expected = {duration: 15, width: 540, height: 960}, file = '') {
  const streams = meta.streams || [];
  const video = streams.find((stream) => stream.codec_type === 'video');
  const audio = streams.find((stream) => stream.codec_type === 'audio');
  const duration = Number(meta.format?.duration || 0);
  const checks = [
    {id: 'arquivo-existe', ok: !file || fs.existsSync(file), detail: file},
    {id: 'codec-video', ok: video?.codec_name === 'h264', detail: video?.codec_name},
    {id: 'codec-audio', ok: audio?.codec_name === 'aac', detail: audio?.codec_name},
    {id: 'dimensao', ok: video?.width === expected.width && video?.height === expected.height, detail: video ? `${video.width}x${video.height}` : 'sem vídeo'},
    {id: 'duracao', ok: Math.abs(duration - expected.duration) < 0.35, detail: `${duration.toFixed(3)}s`},
    {id: 'decode-disponivel', ok: Boolean(video && audio), detail: streams.length}
  ];
  return {ok: checks.every((check) => check.ok), checks, duration};
}

async function measureRms(file, start, duration) {
  const args = [
    '-hide_banner', '-ss', String(start), '-t', String(duration), '-i', file,
    '-af', 'astats=metadata=1:measure_overall=RMS_level,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-',
    '-f', 'null', '-'
  ];
  const result = await run('ffmpeg', args).catch((error) => ({stdout: '', stderr: error.message}));
  const text = `${result.stdout || ''}\n${result.stderr || ''}`;
  const matches = [...text.matchAll(/RMS_level=(-?[0-9.]+)/g)].map((match) => Number(match[1]));
  return matches.length ? matches[matches.length - 1] : null;
}

async function transcribeNarrationSafe(file, jobsDir) {
  if (!groqConfigured() || !file || !fs.existsSync(file)) return {transcript: null, analysis: null, warnings: ['Groq não configurado; narração sem transcrição automática.']};
  const warnings = [];
  try {
    const transcript = await transcribeAudio(file);
    let analysis = null;
    try {
      analysis = await analyzeNarrationContent(transcript);
    } catch (error) {
      warnings.push(`Análise semântica da narração falhou: ${error.message}`);
    }
    fs.writeFileSync(path.join(jobsDir, 'narracao-transcricao.json'), JSON.stringify({transcript, analysis}, null, 2));
    return {transcript, analysis, warnings};
  } catch (error) {
    return {transcript: null, analysis: null, warnings: [`Transcrição Groq falhou: ${error.message}`]};
  }
}

function inheritCreativePlan(project, revision, currentJobId, jobsDir) {
  try {
    const {listJobs} = require('./store');
    const candidatos = listJobs()
      .filter((job) => job.projectId === project.id && job.id !== currentJobId)
      .sort((a, b) => {
        const aBase = revision?.baseRevisionId && a.revisionId === revision.baseRevisionId ? 1 : 0;
        const bBase = revision?.baseRevisionId && b.revisionId === revision.baseRevisionId ? 1 : 0;
        if (aBase !== bBase) return bBase - aBase;
        const aOk = a.status === 'concluido' ? 1 : 0;
        const bOk = b.status === 'concluido' ? 1 : 0;
        if (aOk !== bOk) return bOk - aOk;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });
    for (const job of candidatos) {
      const planPath = path.resolve(__dirname, '..', 'jobs', job.id, 'creative-plan.json');
      if (!fs.existsSync(planPath)) continue;
      const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
      if (!Array.isArray(plan.cenas) || plan.cenas.length < 5) continue;
      const herdado = {...plan, provider: `${plan.provider || 'ia'}+herdado`, custo: 0, herdadoDe: job.id};
      fs.writeFileSync(path.join(jobsDir, 'creative-plan.json'), JSON.stringify(herdado, null, 2));
      return herdado;
    }
  } catch {
    return null;
  }
  return null;
}

function firstImageAsset(project) {
  // NUNCA substituir o sujeito do briefing por arte de demo: sem imagem do usuário,
  // o render vai para tratamento tipográfico/procedural (audit BUG A).
  const asset = (project.assets || []).find((item) => item.publicPath && /\.(webp|png|jpe?g)$/i.test(item.publicPath));
  return asset?.publicPath || null;
}

async function processJob(jobId, payload) {
  if (running.has(jobId)) return;
  running.add(jobId);
  setStage(jobId, 'analisando-narracao', 2);
  const jobsDir = path.resolve(__dirname, '..', 'jobs', jobId);
  fs.mkdirSync(jobsDir, {recursive: true});

  try {
    const project = payload.project;
    const revision = payload.revision;
    const windowSeconds = Number(payload.window?.duration) || 15;
    const generatedDir = path.resolve(__dirname, '..', 'public', 'generated');
    const narrationBase = `${project.id}-narracao`;
    let narrationFile = project.voiceoverPath ? path.resolve(project.voiceoverPath) : null;
    let narrationProvider = narrationFile ? 'narracao-enviada-pelo-usuario' : null;
    const warnings = [];
    let voiceTranscript = null;
    let narrationAnalysis = null;

    setStage(jobId, 'analisando-narracao', 4);
    if (narrationFile && fs.existsSync(narrationFile)) {
      const analyzed = await transcribeNarrationSafe(narrationFile, jobsDir);
      voiceTranscript = analyzed.transcript;
      narrationAnalysis = analyzed.analysis;
      warnings.push(...analyzed.warnings);
    }

    setStage(jobId, 'direcao-criativa-ia', 8);
    const baseRevision = (project.revisions || []).find((item) => item.id === revision.baseRevisionId);
    const mudaDirecao = ['creativeDirection', 'narrationText'].some((campo) => {
      const atual = revision.changes?.[campo];
      if (!atual) return false;
      return !baseRevision || baseRevision.changes?.[campo] !== atual;
    });
    const herdado = mudaDirecao ? null : inheritCreativePlan(project, revision, jobId, jobsDir);
    let creativePlan = herdado || await buildCreativePlan({project, revision, transcript: voiceTranscript, workDir: jobsDir});
    updateJob(jobId, {
      progress: 12,
      creativeAnalysis: {
        provider: creativePlan.provider,
        model: creativePlan.model,
        custo: creativePlan.custo,
        erro: creativePlan.erro,
        objetivo: creativePlan.objetivo,
        analise: creativePlan.analise
      }
    });

    if (!narrationFile || !fs.existsSync(narrationFile)) {
      setStage(jobId, 'gerando-narracao', 13);
      const narration = await synthesizeNarration({
        text: creativePlan.narracao || revision.changes.narrationText,
        outDir: generatedDir,
        baseName: narrationBase
      });
      narrationFile = narration.file;
      narrationProvider = narration.provider;
      warnings.push(...(narration.warnings || []));
      const analyzed = await transcribeNarrationSafe(narrationFile, jobsDir);
      voiceTranscript = analyzed.transcript;
      narrationAnalysis = analyzed.analysis;
      warnings.push(...analyzed.warnings);
      updateJob(jobId, {progress: 16, narrationProvider, warnings});
    }

    // Sessão de áudio do estúdio: palavras medidas → plano de deixas.
    setStage(jobId, 'plano-de-deixas', 17);
    const audioDir = path.join(jobsDir, 'audio');
    fs.mkdirSync(path.join(audioDir, 'originais'), {recursive: true});
    fs.mkdirSync(path.join(audioDir, 'sessao'), {recursive: true});
    let palavras = null;
    let cuePlan = null;
    const narrationMeta = project.narration || {};
    if (narrationMeta.palavrasFile && fs.existsSync(narrationMeta.palavrasFile)) {
      try {
        palavras = JSON.parse(fs.readFileSync(narrationMeta.palavrasFile, 'utf8'));
      } catch (error) {
        warnings.push(`palavras.json ilegível, reconstruindo da transcrição: ${error.message}`);
      }
    }
    if (!palavras && voiceTranscript?.words?.length) {
      palavras = buildPalavras(fromWhisperWords(voiceTranscript.words), 'groq-whisper', project.script?.dialogue);
    }
    if (palavras?.words?.length) {
      fs.writeFileSync(path.join(audioDir, 'palavras.json'), JSON.stringify(palavras, null, 2));
      cuePlan = buildCuePlan(project, palavras, project.cuePlan || {});
      fs.writeFileSync(path.join(audioDir, 'plano_de_deixas.json'), JSON.stringify(cuePlan, null, 2));
      try {
        const divergence = checkDivergence(project.script?.dialogue || [], voiceTranscript?.text || '');
        fs.writeFileSync(path.join(jobsDir, 'divergencia-roteiro.json'), JSON.stringify(divergence, null, 2));
        if (divergence.coverage < 0.9 && divergence.expectedWords) {
          warnings.push(`A locução cobre ${Math.round(divergence.coverage * 100)}% do roteiro — confira divergencias antes de exportar.`);
        }
        updateProject(project.id, {cuePlan, narration: {...narrationMeta, divergence}});
      } catch {
        updateProject(project.id, {cuePlan});
      }
    } else if (project.script?.dialogue?.length) {
      warnings.push('Sem tempos por palavra — direção de cena fica por estimativa de segmento.');
    }

    // Narração no relógio da sessão (stem de voz para o pacote).
    try {
      const voiceTarget = path.join(audioDir, 'sessao', `voz_master${path.extname(narrationFile) || '.wav'}`);
      fs.copyFileSync(narrationFile, voiceTarget);
    } catch (error) {
      warnings.push(`Stem de voz não gravado: ${error.message}`);
    }

    // Trilha: asset de papel 'trilha' vence o padrão pulso.wav.
    let musicRel = 'music/pulso.wav';
    const trilha = (project.assets || []).find((asset) => asset.role === 'trilha' && (asset.publicPath || asset.path));
    if (trilha) {
      const source = trilha.path ? path.resolve(trilha.path) : path.resolve(__dirname, '..', 'public', trilha.publicPath);
      if (fs.existsSync(source)) {
        const target = path.join(generatedDir, `${project.id}-trilha${path.extname(source) || '.wav'}`);
        fs.copyFileSync(source, target);
        musicRel = path.relative(path.resolve(__dirname, '..', 'public'), target).replace(/\\/g, '/');
        fs.copyFileSync(source, path.join(audioDir, 'originais', `musica${path.extname(source) || '.mp3'}`));
      } else {
        warnings.push(`Trilha "${trilha.name}" não encontrada no disco; usando pulso.wav.`);
      }
    } else {
      const fallbackMusic = path.resolve(__dirname, '..', 'public', 'music', 'pulso.wav');
      if (fs.existsSync(fallbackMusic)) fs.copyFileSync(fallbackMusic, path.join(audioDir, 'originais', 'musica.wav'));
    }

    // Linha de efeitos: cues com sfx resolvem arquivos do projeto; o sidecar posiciona pelo contato.
    let sfxRel = null;
    const sfxCues = (cuePlan?.cues || []).filter((cue) => cue.sfx);
    if (sfxCues.length && sidecar.sidecarAvailable()) {
      const sfxAssets = (project.assets || []).filter((asset) => asset.role === 'efeito-sonoro');
      for (const cue of sfxCues) {
        const asset = sfxAssets.find((item) => (item.metadata?.sfxId || path.parse(item.name || '').name) === cue.sfx);
        if (!asset) continue;
        const source = asset.path ? path.resolve(asset.path) : path.resolve(__dirname, '..', 'public', asset.publicPath || '');
        if (fs.existsSync(source)) fs.copyFileSync(source, path.join(audioDir, 'originais', `${cue.sfx}${path.extname(source) || '.wav'}`));
      }
      try {
        const fxOut = path.join(generatedDir, `${project.id}-efeitos-${jobId.slice(-6)}.wav`);
        const result = await sidecar.runSidecar('sfx-timeline', ['--job', audioDir, '--out', fxOut, '--seconds', '15']);
        if (fs.existsSync(fxOut) && result?.placed > 0) {
          sfxRel = path.relative(path.resolve(__dirname, '..', 'public'), fxOut).replace(/\\/g, '/');
        }
        (result?.errors || []).forEach((e) => warnings.push(`Efeito ${e.sfx || e.id}: ${e.error}`));
      } catch (error) {
        warnings.push(`Linha de efeitos não montada: ${error.message}`);
      }
    } else if (sfxCues.length) {
      warnings.push('Cues de efeitos existem, mas o motor Python de áudio não está disponível.');
    }

    const publicDir = path.resolve(__dirname, '..', 'public');
    let narrationRel = path.relative(publicDir, narrationFile).replace(/\\/g, '/');
    if (narrationRel.startsWith('..')) {
      const target = path.join(generatedDir, `${narrationBase}${path.extname(narrationFile) || '.wav'}`);
      fs.copyFileSync(narrationFile, target);
      narrationRel = path.relative(publicDir, target).replace(/\\/g, '/');
    }

    const bruto = (project.assets || []).find((asset) => asset.role === 'bruto' && asset.publicPath);
    const compositionId = bruto ? 'BrutoComGuia' : 'AnuncioCinematico';
    let audioEnvelope = [];
    try {
      audioEnvelope = await analyzeAudioEnvelope(path.resolve(publicDir, 'music', 'pulso.wav'), {frames: 450, fps: 30});
    } catch (error) {
      warnings.push(`Envelope da trilha indisponível: ${error.message}`);
    }
    // Legendas: quando há tabela de palavras, os cortes seguem o tempo medido.
    const captionSegments = cuePlan?.subtitles?.length
      ? cuePlan.subtitles.map((sub) => ({
        start: palavras.words[sub.first].start,
        end: palavras.words[sub.last].end + 0.09,
        text: sub.text
      }))
      : (voiceTranscript?.segments || []);

    const keyVisual = firstImageAsset(project);
    const buildProps = (plan) => ({
      title: project.title,
      heroTreatment: revision.changes.heroTreatment,
      musicDipFinal: revision.changes.musicDipFinal,
      narration: narrationRel,
      voiceEnabled: revision.changes.voiceEnabled !== false,
      captionsEnabled: revision.changes.captionsEnabled !== false,
      voiceSegments: captionSegments,
      voiceTranscript: voiceTranscript?.text || '',
      narrationAnalysis,
      creativePlan: plan,
      audioEnvelope,
      music: musicRel,
      sfx: sfxRel,
      keyVisual,
      hasProductImage: Boolean(keyVisual),
      scriptLines: (project.script?.dialogue || []).map((line) => ({text: line.text, delivery: line.delivery || ''})).filter((line) => line.text?.trim()),
      scriptScenes: (project.script?.scenes || []).map((scene) => ({id: scene.id, purpose: scene.purpose, visualDirection: scene.visualDirection || ''})),
      cta: project.script?.cta || '',
      // A composição escala as cenas por este valor — precisa ser a duração da
      // JANELA renderizada (narração/plano/envelope são todos da janela), não a
      // duração do projeto: com projeto de 30s e prévia de 15s, as cenas eram
      // escaladas para 900 frames e só a primeira metade aparecia nos 450.
      durationSeconds: Number(windowSeconds) || 15,
      styleGuide: project.styleGuide,
      ...(bruto ? {sourceVideo: bruto.publicPath} : {})
    });

    // Render + verificação técnica de uma tentativa. Cada tentativa grava props
    // e MP4 próprios — o ciclo de QA compara tentativas por evidência.
    const renderAttempt = async (plan, tag, progressBase) => {
      const propsFile = path.join(jobsDir, tag === 'v1' ? 'props.json' : `props-${tag}.json`);
      fs.writeFileSync(propsFile, JSON.stringify(buildProps(plan), null, 2));
      const output = path.join(jobsDir, tag === 'v1' ? 'render.mp4' : `render-${tag}.mp4`);
      await new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [
          path.resolve(__dirname, 'render.cjs'),
          '--composition', compositionId,
          '--props', propsFile,
          '--out', output,
          '--job', jobId
        ], {windowsHide: true});
        let stderr = '';
        child.stdout.on('data', (chunk) => {
          const text = chunk.toString();
          for (const line of text.split(/\r?\n/)) {
            const match = line.match(/^CLIPQUICK_PROGRESS\s+\S+\s+(\d+)/);
            if (match) {
              const percent = Math.min(progressBase + 60, progressBase + Math.round(Number(match[1]) * 0.6));
              const {getJob} = require('./store');
              if (getJob(jobId)?.status !== 'renderizando') setStage(jobId, 'renderizando', percent);
              else updateJob(jobId, {progress: percent});
            }
          }
        });
        child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
        child.on('error', reject);
        child.on('close', (code) => {
          if (code === 0 && fs.existsSync(output)) resolve();
          else reject(new Error(stderr || `Render saiu com código ${code}`));
        });
      });
      const meta = await probeMedia(output);
      const report = validateMp4(meta, {duration: 15, width: 540, height: 960}, output);
      if (!report.ok) {
        throw new Error(`Verificação reprovou: ${report.checks.filter((check) => !check.ok).map((check) => check.id).join(', ')}`);
      }
      return {output, report};
    };

    const qaMaxRepairs = Math.max(0, Math.min(2, Number(process.env.CLIPQUICK_QA_MAX_REPAIRS ?? 1)));
    const qaLoop = [];
    let activePlan = creativePlan;
    let tempOutput = null;
    let report = null;
    let qualityCritique = null;

    for (let attempt = 1; attempt <= qaMaxRepairs + 1; attempt += 1) {
      const tag = `v${attempt}`;
      if (attempt > 1) setStage(jobId, 'renderizando', 30);
      const rendered = await renderAttempt(activePlan, tag, attempt === 1 ? 18 : 30);
      tempOutput = rendered.output;
      report = rendered.report;

      setStage(jobId, attempt === 1 ? 'verificando' : 'critica-ia', 96);
      try {
        setStage(jobId, 'critica-ia', 97);
        qualityCritique = await critiqueRenderedVideo(tempOutput, activePlan);
        if (qualityCritique) fs.writeFileSync(path.join(jobsDir, `critica-qualidade${attempt > 1 ? `-${tag}` : ''}.json`), JSON.stringify(qualityCritique, null, 2));
      } catch (error) {
        warnings.push(`Crítica de qualidade IA indisponível: ${error.message}`);
      }

      const nota = qualityCritique?.nota_0_a_10 ?? null;
      const aprovado = qualityCritique ? Boolean(qualityCritique.aprovado) && (nota === null || nota >= 6) : true;
      qaLoop.push({tentativa: attempt, nota, aprovado, veredito: String(qualityCritique?.veredito || '').slice(0, 240), render: path.basename(tempOutput)});

      // Aprovado, sem crítica disponível, ou limite de tentativas: encerra.
      if (!qualityCritique || aprovado || attempt > qaMaxRepairs) break;

      // Reparo dirigido: o diretor revê o filme reprovado e reescreve o plano.
      setStage(jobId, 'reparo-criativo', 25);
      const repaired = await repairCreativePlan({plan: activePlan, critique: qualityCritique, project, videoPath: tempOutput, workDir: jobsDir}).catch((error) => {
        warnings.push(`Reparo criativo indisponível: ${error.message}`);
        return null;
      });
      if (!repaired) break;
      activePlan = repaired;
      warnings.push(`Prévia re-renderizada após reparo criativo (crítica anterior: nota ${nota ?? '–'}/10).`);
    }

    // A tentativa final é sempre a última renderizada — a única que endereça a
    // crítica mais recente. O histórico qaLoop prova a evolução das notas.
    creativePlan = activePlan;

    // Pacote sonoro do estúdio: stems + pré-mix + manifesto + relatório.
    let audioPackage = null;
    if (palavras?.words?.length && sidecar.sidecarAvailable()) {
      try {
        setStage(jobId, 'pacote-de-audio', 98);
        const filmSeconds = Math.max(15, palavras.words.at(-1).end + 0.6);
        audioPackage = await sidecar.mixPackage({jobDir: audioDir, filmSeconds});
      } catch (error) {
        warnings.push(`Pacote de áudio não montado: ${error.message}`);
      }
    }

    setStage(jobId, 'exportando', 99);
    const versionNumber = Math.max(1, project.revisions.findIndex((item) => item.id === revision.id) + 1);
    const filename = `${safeSlug(project.title)}-v${String(versionNumber).padStart(3, '0')}-${jobId.slice(-6)}.mp4`;
    const finalDir = exportRoot();
    fs.mkdirSync(finalDir, {recursive: true});
    const finalPath = path.join(finalDir, filename);
    fs.copyFileSync(tempOutput, finalPath);
    const rmsFinal = await measureRms(finalPath, 12, 3).catch(() => null);
    updateJob(jobId, {
      status: 'concluido',
      progress: 100,
      artifacts: [{type: 'video/mp4', path: finalPath, url: `/exports/${filename}`, filename}],
      verification: {...report, rmsFinalDb: rmsFinal, destination: finalDir},
      narrationProvider,
      warnings,
      qualityCritique,
      qaLoop,
      audioPackage,
      cuePlan: cuePlan ? {scenes: cuePlan.scenes.length, cues: cuePlan.cues.length, subtitles: cuePlan.subtitles.length, words: cuePlan.stats?.words, coverage: cuePlan.stats?.coverage} : null,
      creativeAnalysis: {
        provider: creativePlan.provider,
        model: creativePlan.model,
        custo: creativePlan.custo,
        objetivo: creativePlan.objetivo,
        analise: creativePlan.analise
      }
    });
  } catch (error) {
    updateJob(jobId, {status: 'falhou', error: error.message, progress: 100});
  } finally {
    running.delete(jobId);
  }
}

// Cadência do estúdio: o vídeo só nasce DEPOIS do roteiro e da narração —
// é a narração medida que dita cortes, legendas e deixas. Sem ela o render
// sai mudo e sem ritmo, então barramos aqui com orientação clara.
function renderReadiness(project) {
  const faltando = [];
  if (!project.script?.dialogue?.some((line) => String(line.text || '').trim())) faltando.push('roteiro');
  const temVoz = project.voiceoverPath && fs.existsSync(path.resolve(project.voiceoverPath));
  if (!temVoz) faltando.push('narracao');
  return {pronto: faltando.length === 0, faltando};
}

function startPreviewRender(project, revision) {
  const {activeJobForProject} = require('./store');
  const readiness = renderReadiness(project);
  if (!readiness.pronto) {
    const passos = [];
    if (readiness.faltando.includes('roteiro')) passos.push('gere o roteiro com falas no passo Roteiro');
    if (readiness.faltando.includes('narracao')) passos.push('gere a narração por IA ou envie sua voz no passo Narração');
    const error = new Error(`O vídeo ainda não pode ser criado: ${passos.join(' e depois ')}. A narração medida é o que dita os cortes e as legendas.`);
    error.code = 'PIPELINE_FORA_DE_ORDEM';
    error.faltando = readiness.faltando;
    throw error;
  }
  // Duplo-clique ou reenvio: se já existe job ativo para o projeto, devolve o
  // job em andamento em vez de empilhar renders concorrentes do mesmo material.
  const existente = activeJobForProject(project.id);
  if (existente) return {...existente, jaEmAndamento: true};
  const job = createJob({
    type: 'preview_15s',
    projectId: project.id,
    revisionId: revision.id,
    revisionLabel: revision.label,
    contentVersion: Number(project.contentVersion || 1),
    window: {start: 0, duration: 15, frames: 450, fps: 30}
  });
  const snapshot = JSON.parse(JSON.stringify({project, revision}));
  snapshot.window = job.window;
  setImmediate(() => processJob(job.id, snapshot));
  return job;
}

module.exports = {startPreviewRender, exportRoot, probeMedia, measureRms, validateMp4, renderReadiness, STAGES};
