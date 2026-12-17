// Plano de deixas: cenas delimitadas por índice de palavra, cues ancorados
// em palavras exatas, pausas medidas e automação musical. O contrato entre
// a fala medida e a direção de cena/som.
const {normToken, tokenize} = require('./divergence');

// Casa as palavras de cada fala na sequência medida, em ordem.
// Retorna {first,last} por linha; tolera desvios pontuais do take.
function mapLinesToWords(lines, words) {
  const norm = words.map((w) => normToken(w.text));
  let cursor = 0;
  return lines.map((line) => {
    const tokens = tokenize(line.text).filter(Boolean);
    if (!tokens.length) return {first: null, last: null, matched: 0, total: 0};
    let first = -1;
    let last = -1;
    let matched = 0;
    let i = cursor;
    for (const tok of tokens) {
      let found = -1;
      for (let j = i; j < Math.min(norm.length, i + 16); j += 1) {
        if (norm[j] === tok) {
          found = j;
          break;
        }
      }
      if (found === -1) continue;
      if (first === -1) first = found;
      last = found;
      matched += 1;
      i = found + 1;
    }
    if (first !== -1) cursor = last + 1;
    return {first, last, matched, total: tokens.length};
  });
}

// Agrupa palavras em unidades de legenda (≤6 palavras, ≤3 s, ≤46 chars, fim em pontuação).
function groupSubtitles(words) {
  const groups = [];
  let cur = [];
  const flush = () => {
    if (!cur.length) return;
    groups.push({first: cur[0].index, last: cur[cur.length - 1].index, text: cur.map((w) => w.text).join(' ')});
    cur = [];
  };
  for (const w of words) {
    cur.push(w);
    const joined = cur.map((x) => x.text).join(' ');
    const dur = cur[cur.length - 1].end - cur[0].start;
    if (cur.length >= 6 || dur >= 3.0 || joined.length >= 46 || /[.!?…,:;]$/.test(w.text)) flush();
  }
  flush();
  return groups;
}

function detectPauses(words, minGapMs = 130) {
  const pauses = [];
  for (let i = 0; i < words.length - 1; i += 1) {
    const gap = (words[i + 1].start - words[i].end) * 1000;
    if (gap > minGapMs) pauses.push({after_word: i, ms: Math.round(gap)});
  }
  return pauses;
}

// Monta o plano de deixas a partir do roteiro + tabela de palavras medida.
// scenes/cues do roteiro herdam as âncoras de palavra; cues extras podem vir
// de um plano de IA depois — a validação de âncora é sempre local.
function buildCuePlan(project, palavras, overrides = {}) {
  const words = palavras?.words || [];
  const script = project.script || {};
  const lines = (script.dialogue || []).filter((line) => String(line.text || '').trim());
  const lineMap = mapLinesToWords(lines, words);

  const scenes = [];
  const sceneOrder = [];
  lines.forEach((line, index) => {
    const range = lineMap[index];
    if (range.first === null) return;
    const lastScene = scenes[scenes.length - 1];
    if (lastScene && lastScene.id === line.sceneId) {
      lastScene.last = range.last;
      lastScene.dialogue_lines.push(index);
    } else {
      sceneOrder.push(line.sceneId);
      scenes.push({
        id: line.sceneId || `cena-${scenes.length + 1}`,
        purpose: (script.scenes || []).find((s) => s.id === line.sceneId)?.purpose || 'desenvolvimento',
        first: range.first,
        last: range.last,
        dialogue_lines: [index]
      });
    }
  });
  // Cenas do roteiro sem fala encaixam pela última palavra conhecida.
  (script.scenes || []).forEach((scene) => {
    if (sceneOrder.includes(scene.id)) return;
    const previous = scenes[scenes.length - 1];
    scenes.push({id: scene.id, purpose: scene.purpose || 'respiro', first: previous ? previous.last + 1 : 0, last: previous ? previous.last + 1 : 0, dialogue_lines: []});
  });

  const subtitles = groupSubtitles(words);
  const pauses = detectPauses(words);

  // Dips musicais automáticos nas pausas significativas + fim.
  const dips = pauses
    .filter((p) => p.ms >= 320)
    .map((p) => ({word_index: p.after_word + 1, to_db: -7, width_s: Math.min(2.2, p.ms / 1000 + 0.8)}));

  const cues = (overrides.cues || []).map((cue, index) => {
    const wordIndex = Number(cue.script_word_index);
    const valid = Number.isInteger(wordIndex) && wordIndex >= 0 && wordIndex < words.length;
    return {
      id: String(cue.id || `cue-${index + 1}`),
      script_word_index: valid ? wordIndex : null,
      anchor: valid ? words[wordIndex].text : String(cue.anchor || ''),
      sfx: cue.sfx ? String(cue.sfx) : null,
      action: String(cue.action || 'accent').slice(0, 60),
      contact_offset_ms: Number(cue.contact_offset_ms || 0),
      gain_db: cue.gain_db != null ? Number(cue.gain_db) : undefined,
      valid_anchor: valid
    };
  }).filter((cue) => cue.script_word_index !== null || !cue.sfx);

  return {
    version: 1,
    sample_rate: palavras?.sample_rate || 48000,
    fps: 30,
    canonical_tokens: palavras?.canonical_tokens || words.map((w) => w.text),
    word_source: palavras?.source || null,
    scenes,
    cues,
    subtitles,
    pauses,
    music: {below_voice_db: 16, dips, ...(overrides.music || {})},
    stats: {
      words: words.length,
      lines_mapped: lineMap.filter((l) => l.first !== null).length,
      lines_total: lines.length,
      coverage: lineMap.reduce((s, l) => s + l.matched, 0) / Math.max(1, lineMap.reduce((s, l) => s + l.total, 0))
    }
  };
}

module.exports = {buildCuePlan, detectPauses, groupSubtitles, mapLinesToWords};
