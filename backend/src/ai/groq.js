const fs = require('node:fs');
const path = require('node:path');
require('../env');
const {extractJson, text, asArray} = require('./json');

const GROQ_URL = 'https://api.groq.com/openai/v1';

function groqConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}

// Camada de texto do estúdio: Groq se houver chave; senão OpenRouter.
function textProvider() {
  if (groqConfigured()) return 'groq';
  try {
    const {openRouterConfigured} = require('./openrouter');
    if (openRouterConfigured()) return 'openrouter';
  } catch { /* opcional */ }
  return null;
}

async function chatJson(opts) {
  const provider = textProvider();
  if (provider === 'groq') return {...(await groqChatJson(opts)), provider};
  if (provider === 'openrouter') {
    const {openRouterTextJson} = require('./openrouter');
    return {...(await openRouterTextJson(opts)), provider};
  }
  throw new Error('Nenhum provedor de texto configurado (GROQ_API_KEY ou OPENROUTER_API_KEY).');
}

async function groqChatJson({system, user, model = process.env.GROQ_TEXT_MODEL || 'qwen/qwen3.8-27b', temperature = 0.15, maxTokens = 1800}) {
  if (!groqConfigured()) throw new Error('GROQ_API_KEY não configurada.');
  const response = await fetch(`${GROQ_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model,
      temperature,
      max_completion_tokens: maxTokens,
      messages: [
        {role: 'system', content: system},
        {role: 'user', content: user}
      ]
    })
  });
  const payload = await response.json().catch(async () => ({error: await response.text()}));
  if (!response.ok) {
    throw new Error(`Groq respondeu ${response.status}: ${JSON.stringify(payload).slice(0, 240)}`);
  }
  const content = payload.choices?.[0]?.message?.content || '';
  return {data: extractJson(content), raw: content, usage: payload.usage, model: payload.model || model};
}

function groupWordsIntoCues(words, {maxWords = 6, maxDuration = 3.0, maxChars = 46} = {}) {
  const cues = [];
  let current = [];
  const flush = () => {
    if (!current.length) return;
    cues.push({
      start: Number(current[0].start || 0),
      end: Number(current[current.length - 1].end || 0),
      text: current.map((item) => String(item.word || '').trim()).filter(Boolean).join(' ')
    });
    current = [];
  };
  for (const word of words) {
    if (!word || !String(word.word || '').trim()) continue;
    current.push(word);
    const duration = Number(word.end || 0) - Number(current[0].start || 0);
    const joined = current.map((item) => String(item.word || '').trim()).join(' ');
    if (current.length >= maxWords || duration >= maxDuration || joined.length >= maxChars || /[.!?…,:;]$/.test(String(word.word).trim())) {
      flush();
    }
  }
  flush();
  return cues;
}

function splitLongSegments(segments, {maxDuration = 3.0, maxChars = 46} = {}) {
  const out = [];
  for (const segment of segments) {
    const words = String(segment.text || '').split(/\s+/).filter(Boolean);
    const duration = segment.end - segment.start;
    if (!words.length || (duration <= maxDuration && segment.text.length <= maxChars)) {
      out.push(segment);
      continue;
    }
    const totalChars = words.reduce((sum, word) => sum + word.length + 1, 0);
    let chunk = [];
    let chunkChars = 0;
    let cursor = segment.start;
    const flush = () => {
      if (!chunk.length) return;
      const share = chunkChars / totalChars;
      const end = Math.min(segment.end, cursor + duration * share);
      out.push({start: cursor, end, text: chunk.join(' ')});
      cursor = end;
      chunk = [];
      chunkChars = 0;
    };
    for (const word of words) {
      chunk.push(word);
      chunkChars += word.length + 1;
      const projected = duration * (chunkChars / totalChars);
      if (chunk.join(' ').length >= maxChars || projected >= maxDuration || /[.!?…,:;]$/.test(word)) flush();
    }
    flush();
  }
  return out.filter((segment) => segment.text && segment.end > segment.start);
}

async function transcribeAudio(file) {
  if (!groqConfigured()) throw new Error('GROQ_API_KEY não configurada.');
  const buffer = fs.readFileSync(file);
  const form = new FormData();
  const type = path.extname(file).toLowerCase() === '.wav' ? 'audio/wav' : 'audio/mpeg';
  form.append('file', new Blob([buffer], {type}), path.basename(file));
  form.append('model', process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3-turbo');
  form.append('language', 'pt');
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'segment');
  form.append('timestamp_granularities[]', 'word');

  const response = await fetch(`${GROQ_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: {authorization: `Bearer ${process.env.GROQ_API_KEY}`},
    body: form
  });
  const payload = await response.json().catch(async () => ({error: await response.text()}));
  if (!response.ok) {
    throw new Error(`Groq Whisper respondeu ${response.status}: ${JSON.stringify(payload).slice(0, 240)}`);
  }
  const words = asArray(payload.words);
  let segments;
  if (words.length) {
    segments = groupWordsIntoCues(words);
  } else {
    segments = splitLongSegments(asArray(payload.segments).map((segment) => ({
      start: Number(segment.start || 0),
      end: Number(segment.end || 0),
      text: text(segment.text, '', 300)
    })));
  }
  return {
    text: text(payload.text, '', 3000),
    duration: Number(payload.duration || 0),
    language: payload.language || 'pt',
    words: words.map((word) => ({word: String(word.word || ''), start: Number(word.start || 0), end: Number(word.end || 0)})),
    segments: segments.filter((segment) => segment.text && segment.end > segment.start)
  };
}

function normalizeOperations(value) {
  const allowed = new Set(['visual-treatment', 'audio-gain', 'caption-edit', 'pacing', 'color-grade', 'transition', 'narration-edit', 'creative-direction']);
  return asArray(value).slice(0, 8).map((operation) => ({
    type: allowed.has(operation?.type) ? operation.type : 'creative-direction',
    target: text(operation?.target, 'montagem', 80),
    interval: Array.isArray(operation?.interval) && operation.interval.length === 2 ? operation.interval.map(Number) : null,
    parameters: operation?.parameters && typeof operation.parameters === 'object' ? operation.parameters : {},
    reason: text(operation?.reason, 'Interpretação semântica do pedido.', 220)
  }));
}

function normalizeInterpretation(value, project, provider = 'groq') {
  const revision = project.revisions.find((item) => item.id === project.activeRevisionId) || project.revisions[0];
  const kind = ['preview', 'edit-proposal', 'activate-revision', 'clarification', 'note'].includes(value?.kind) ? value.kind : 'note';
  const operations = normalizeOperations(value?.operations);
  const rawChanges = value?.changes && typeof value.changes === 'object' ? value.changes : {};
  const changes = {};
  if (['neon', 'flat', 'cinema', 'product-premium'].includes(rawChanges.heroTreatment)) changes.heroTreatment = rawChanges.heroTreatment;
  if (typeof rawChanges.musicDipFinal === 'boolean') changes.musicDipFinal = rawChanges.musicDipFinal;
  if (typeof rawChanges.captionsEnabled === 'boolean') changes.captionsEnabled = rawChanges.captionsEnabled;
  if (typeof rawChanges.transitionStyle === 'string') changes.transitionStyle = text(rawChanges.transitionStyle, '', 80);
  if (typeof rawChanges.narrationText === 'string') changes.narrationText = text(rawChanges.narrationText, '', 900);
  if (typeof rawChanges.creativeDirection === 'string') changes.creativeDirection = text(rawChanges.creativeDirection, '', 900);

  const base = {
    kind,
    reply: text(value?.reply, 'Entendi o pedido e vou aplicar com critério cinematográfico.', 700),
    provider
  };
  if (kind === 'activate-revision') {
    return {...base, revisionId: text(value?.revisionId, revision.id, 80)};
  }
  if (kind === 'edit-proposal' && (operations.length || Object.keys(changes).length)) {
    return {
      ...base,
      proposal: {
        baseRevisionId: revision.id,
        operations,
        changes,
        reversible: true,
        scope: text(value?.scope, 'trecho-localizado', 80)
      },
      preview: value?.preview === false ? null : {mode: 'abertura', start: 0, duration: 15}
    };
  }
  if (kind === 'preview') {
    return {...base, preview: {mode: 'abertura', start: 0, duration: 15, revisionId: revision.id}};
  }
  return base;
}

async function interpretarConversa(project, userText) {
  const revision = project.revisions.find((item) => item.id === project.activeRevisionId) || project.revisions[0];
  const system = `Você é o diretor de edição do ClipQuick, um editor de vídeo profissional em português do Brasil.
Interprete pedidos de edição e responda SOMENTE JSON válido, sem markdown.
Decida se o usuário quer: prévia, alteração, voltar versão, esclarecimento ou comentário.
Não prometa o impossível. Preserve trechos não mencionados. Para alterações, gere operações estruturadas e reversíveis.
Tipos de operação permitidos: visual-treatment, audio-gain, caption-edit, pacing, color-grade, transition, narration-edit, creative-direction.
Campos de changes permitidos: heroTreatment (neon|flat|cinema|product-premium), musicDipFinal boolean, captionsEnabled boolean, transitionStyle string, narrationText string, creativeDirection string.
Se houver intervalo, use segundos [inicio,fim]. Responda reply em PT-BR natural e específico.`;
  const user = JSON.stringify({
    pedido: userText,
    projeto: {
      titulo: project.title,
      briefing: project.briefing,
      guia: project.styleGuide,
      revisaoAtual: {id: revision.id, label: revision.label, changes: revision.changes},
      revisoes: project.revisions.map((item) => ({id: item.id, label: item.label, note: item.note}))
    },
    formatoJson: {
      kind: 'preview|edit-proposal|activate-revision|clarification|note',
      reply: 'texto ao usuário',
      revisionId: 'opcional',
      preview: true,
      changes: {},
      operations: [{type: 'creative-direction', target: 'montagem', interval: [0, 15], parameters: {}, reason: 'motivo'}]
    }
  });
  const result = await chatJson({system, user, maxTokens: 1600});
  return normalizeInterpretation(result.data, project, result.provider);
}

async function analyzeNarrationContent(transcript) {
  const system = `Você analisa narrações para edição profissional de vídeo. Responda somente JSON válido.
Extraia intenção, promessa, palavras de ênfase, pausas, orientações visuais e alertas de clareza. Não invente fatos fora do texto.`;
  const user = JSON.stringify({
    transcricao: transcript,
    formatoJson: {
      resumo: '',
      intencao: '',
      palavrasChave: [],
      cuesVisuais: [],
      ritmo: '',
      alertas: []
    }
  });
  const result = await chatJson({system, user, maxTokens: 900, temperature: 0.1});
  return result.data;
}

module.exports = {groqConfigured, groqChatJson, chatJson, textProvider, transcribeAudio, interpretarConversa, analyzeNarrationContent, groupWordsIntoCues};
