// Biblioteca de referências: vídeos que o usuário escolhe como norte de estilo.
// Fontes: pasta `referencias/` do workspace, dirs em CLIPQUICK_REFERENCES_DIR (csv)
// e Downloads filtrado por padrão (SaveClip.App_*, SeekerAI_*, Reel*).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const {run} = require('./voice');
const {probeMediaFile} = require('./localMedia');
const {openRouterConfigured, openRouterChatJson, imagePart} = require('./ai/openrouter');
const {videoStrips} = require('./ai/frameStrips');
const {extractJson} = require('./ai/json');

const VIDEO_EXT = new Set(['.mp4', '.mov', '.mkv', '.webm', '.m4v']);
const DOWNLOAD_PATTERNS = [/^saveclip\.app_/i, /^seekerai_/i, /^reel/i, /^minha_matriz/i];

const DATA_DIR = path.resolve(__dirname, '..', 'data', 'references');
const THUMB_DIR = path.resolve(__dirname, '..', 'public', 'generated', 'referencias');

function idFor(file) {
  return crypto.createHash('sha1').update(path.resolve(file)).digest('hex').slice(0, 12);
}

function extraDirs() {
  return String(process.env.CLIPQUICK_REFERENCES_DIR || '')
    .split(/[;,]/)
    .map((dir) => dir.trim())
    .filter(Boolean)
    .map((dir) => path.resolve(dir));
}

function candidates() {
  const files = new Map();
  const push = (file, source) => {
    if (VIDEO_EXT.has(path.extname(file).toLowerCase()) && fs.existsSync(file)) files.set(path.resolve(file), source);
  };
  const walkDir = (dir, source, depth = 2) => {
    if (!fs.existsSync(dir) || depth < 0) return;
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory() && depth > 0) walkDir(full, source, depth - 1);
      else if (entry.isFile()) push(full, source);
    }
  };
  walkDir(path.resolve(__dirname, '..', '..', 'referencias'), 'referencias');
  for (const dir of extraDirs()) walkDir(dir, 'configurado');
  const downloads = path.join(os.homedir(), 'Downloads');
  if (fs.existsSync(downloads)) {
    for (const name of fs.readdirSync(downloads)) {
      if (DOWNLOAD_PATTERNS.some((pattern) => pattern.test(name))) push(path.join(downloads, name), 'downloads');
    }
  }
  return files;
}

function thumbUrl(file) {
  const id = idFor(file);
  const out = path.join(THUMB_DIR, `${id}.jpg`);
  return fs.existsSync(out) ? `/generated/referencias/${id}.jpg` : null;
}

function analysisFor(file) {
  const file_json = path.join(DATA_DIR, `${idFor(file)}.json`);
  if (!fs.existsSync(file_json)) return null;
  try {
    return JSON.parse(fs.readFileSync(file_json, 'utf8'));
  } catch {
    return null;
  }
}

async function listReferences() {
  const found = candidates();
  const list = [];
  for (const [file, source] of found) {
    const stat = fs.statSync(file);
    const meta = await probeMediaFile(file);
    list.push({
      id: idFor(file),
      name: path.basename(file),
      path: file,
      source,
      bytes: stat.size,
      mtime: stat.mtimeMs,
      duration: meta.duration || null,
      width: meta.width || null,
      height: meta.height || null,
      thumb: thumbUrl(file),
      analysis: analysisFor(file)
    });
  }
  return list.sort((a, b) => b.mtime - a.mtime);
}

function resolveReference(id) {
  for (const [file, source] of candidates()) {
    if (idFor(file) === id) return {file, source};
  }
  return null;
}

async function ensureThumb(file, duration) {
  const id = idFor(file);
  const out = path.join(THUMB_DIR, `${id}.jpg`);
  if (fs.existsSync(out)) return `/generated/referencias/${id}.jpg`;
  fs.mkdirSync(THUMB_DIR, {recursive: true});
  const at = Math.max(0.4, Math.min(8, (duration || 8) * 0.35));
  try {
    await run('ffmpeg', ['-v', 'error', '-y', '-ss', at.toFixed(2), '-i', file, '-vframes', '1', '-vf', 'scale=360:-1', '-q:v', '4', out]);
  } catch {
    return null;
  }
  return fs.existsSync(out) ? `/generated/referencias/${id}.jpg` : null;
}

const ANALYSIS_SYSTEM = `Você é diretor de motion sênior analisando um vídeo de referência. Extraia a FICHA DE ESTILO reproduzível — parâmetros que outro vídeo pode adotar sem copiar o conteúdo. Responda SOMENTE JSON válido, sem markdown.`;

const ANALYSIS_FORMAT = {
  resumo: 'o que o vídeo é e para que serve em uma linha',
  ritmo: {cortesPorMinuto: 0, sensacao: 'lento|moderado|frenetico', descricao: ''},
  paleta: ['#hex dominantes'],
  tipografia: {estilo: '', peso: '', uso: 'títulos/legendas/preço'},
  movimento: {camera: [], transicoes: [], assinatura: 'técnica principal (máscara, paralaxe, match cut…)'},
  audio: {trilha: '', efeitos: '', relacaoComImagem: 'on-beat|contra-ponto|ambiente'},
  estrutura: [{trecho: '0-3s', funcao: 'gancho', como: ''}],
  tecnicas_do_kit: ['nomes de técnicas da biblioteca que se aproximam'],
  regras_adotar: ['o que COPIAR do estilo'],
  regras_evitar: ['o que NÃO trazer (marca, texto, produto alheio)']
};

async function analyzeReference(file, meta) {
  if (!openRouterConfigured()) throw new Error('OPENROUTER_API_KEY não configurada.');
  const workDir = path.join(DATA_DIR, 'strips');
  fs.mkdirSync(workDir, {recursive: true});
  const {strips, duration} = await videoStrips(file, workDir, idFor(file));
  const seconds = meta?.duration || duration;
  const user = `Analise as grades de quadros deste vídeo de referência (${path.basename(file)}, ${seconds ? `${seconds.toFixed(1)}s` : 'duração desconhecida'}). Cada grade tem 9 quadros em ordem cronológica (esquerda→direita, cima→baixo). Ficha em JSON neste formato exato:\n${JSON.stringify(ANALYSIS_FORMAT, null, 1)}`;
  const parts = [
    {type: 'text', text: `${ANALYSIS_SYSTEM}\n\n${user}`},
    ...strips.map((strip) => imagePart(strip))
  ];
  const result = await openRouterChatJson({parts, maxTokens: 2600, temperature: 0.25});
  const data = result.data && typeof result.data === 'object' ? result.data : extractJson(result.raw || '');
  const card = {
    analyzedAt: new Date().toISOString(),
    model: result.model,
    provider: result.provider || 'openrouter',
    resumo: String(data?.resumo || '').slice(0, 400),
    ritmo: data?.ritmo && typeof data.ritmo === 'object' ? data.ritmo : {},
    paleta: Array.isArray(data?.paleta) ? data.paleta.slice(0, 8).map(String) : [],
    tipografia: data?.tipografia && typeof data.tipografia === 'object' ? data.tipografia : {},
    movimento: data?.movimento && typeof data.movimento === 'object' ? data.movimento : {},
    audio: data?.audio && typeof data.audio === 'object' ? data.audio : {},
    estrutura: Array.isArray(data?.estrutura) ? data.estrutura.slice(0, 10) : [],
    tecnicas_do_kit: Array.isArray(data?.tecnicas_do_kit) ? data.tecnicas_do_kit.slice(0, 10).map(String) : [],
    regras_adotar: Array.isArray(data?.regras_adotar) ? data.regras_adotar.slice(0, 10).map(String) : [],
    regras_evitar: Array.isArray(data?.regras_evitar) ? data.regras_evitar.slice(0, 10).map(String) : []
  };
  fs.mkdirSync(DATA_DIR, {recursive: true});
  fs.writeFileSync(path.join(DATA_DIR, `${idFor(file)}.json`), JSON.stringify(card, null, 2));
  return card;
}

function projectReferences(project) {
  const ids = new Set((project?.references || []).map(String));
  const cards = [];
  for (const [file] of candidates()) {
    if (ids.has(idFor(file))) {
      const analysis = analysisFor(file);
      if (analysis) cards.push({id: idFor(file), name: path.basename(file), analysis});
      else cards.push({id: idFor(file), name: path.basename(file), analysis: null});
    }
  }
  return cards;
}

module.exports = {analyzeReference, ensureThumb, idFor, listReferences, projectReferences, resolveReference};
