const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..', 'knowledge');

let cache = null;

function loadTree() {
  if (cache) return cache;
  const files = [];
  const walk = (dir, prefix) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, `${prefix}${entry.name}/`);
      else files.push({id: `${prefix}${entry.name}`, file: full, bytes: entry.size || fs.statSync(full).size});
    }
  };
  walk(ROOT, '');
  cache = {root: ROOT, files};
  return cache;
}

function readKnowledge(id, maxChars = 20000) {
  const tree = loadTree();
  const entry = tree.files.find((item) => item.id === id);
  if (!entry) return null;
  const text = fs.readFileSync(entry.file, 'utf8');
  return text.length > maxChars ? `${text.slice(0, maxChars)}\n…[trecho]` : text;
}

const TECHNIQUE_HEADER = /^##\s+(.+)$/gm;

// Índice leve das fichas de técnicas medidas em biblioteca/TECNICAS.md.
// Cada ficha tem nome e intervalos de quadros reais — usada para dar vocabulário
// executável ao diretor sem injetar o documento inteiro.
function techniqueIndex() {
  const text = readKnowledge('biblioteca/TECNICAS.md', 200000) || '';
  const index = [];
  let match;
  while ((match = TECHNIQUE_HEADER.exec(text))) {
    index.push({heading: match[1].trim(), offset: match.index});
  }
  return index;
}

function techniqueSheet(heading) {
  const text = readKnowledge('biblioteca/TECNICAS.md', 200000);
  if (!text) return null;
  const idx = techniqueIndex();
  const item = idx.find((entry) => entry.heading.toLowerCase().includes(String(heading || '').toLowerCase()));
  if (!item) return null;
  const next = idx[idx.indexOf(item) + 1];
  return text.slice(item.offset, next ? next.offset : Math.min(item.offset + 8000, text.length)).trim();
}

// Seleciona fichas relevantes para os termos citados (roteiro, direção, pedido).
// Retorna no máximo `limit` fichas curtas para entrar no contexto do diretor.
function relevantTechniques(terms, {limit = 3, maxCharsEach = 2400} = {}) {
  const haystack = String(terms || '').toLowerCase();
  if (!haystack.trim()) return [];
  const scored = techniqueIndex()
    .map((entry) => {
      const words = entry.heading.toLowerCase().split(/[^a-zà-ú0-9]+/i).filter((word) => word.length > 3);
      const score = words.reduce((sum, word) => sum + (haystack.includes(word) ? 1 : 0), 0);
      return {...entry, score};
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  return scored
    .map((entry) => {
      const sheet = techniqueSheet(entry.heading);
      return sheet ? {heading: entry.heading, sheet: sheet.slice(0, maxCharsEach)} : null;
    })
    .filter(Boolean);
}

function coreDirection(maxChars = 6000) {
  return readKnowledge('PROMPT_MESTRE.txt', maxChars);
}

function audioDirection() {
  return readKnowledge('audio/DIRECAO_DE_AUDIO.md');
}

function listKnowledge() {
  return loadTree().files.map((item) => item.id);
}

module.exports = {audioDirection, coreDirection, listKnowledge, readKnowledge, relevantTechniques, techniqueIndex, techniqueSheet};
