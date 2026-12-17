// Tabela canônica de palavras em Node — mesmo schema do palavras.json do sidecar.
// Usada quando a fonte de tempos é o Whisper (voz enviada ou fallback sem ElevenLabs).
const {normToken} = require('./divergence');

const R = 48000;
const SAMPLES_PER_FRAME = 1600; // 48k / 30fps

function fromWhisperWords(rawWords, {source = 'groq-whisper', offsetSecs = 0} = {}) {
  const words = [];
  for (const item of rawWords || []) {
    const text = String(item.word || item.text || '').trim();
    if (!text) continue;
    const a = Math.max(0, Number(item.start || 0) + offsetSecs);
    const b = Math.max(a, Number(item.end || 0) + offsetSecs);
    const si = Math.round(a * R);
    const so = Math.round(b * R);
    words.push({
      index: words.length,
      text,
      start: Number(a.toFixed(6)),
      end: Number(b.toFixed(6)),
      sample_in: si,
      sample_out: so,
      frame_in: Math.floor(si / SAMPLES_PER_FRAME),
      frame_out: Math.ceil(so / SAMPLES_PER_FRAME),
      source
    });
  }
  return words;
}

function canonicalTokens(lines) {
  return (lines || []).flatMap((line) => String(line.text || '').split(/\s+/).filter(Boolean));
}

function buildPalavras(words, source, scriptLines) {
  const tokens = canonicalTokens(scriptLines);
  const esperados = tokens.map(normToken).filter(Boolean);
  const lidos = words.map((w) => normToken(w.text)).filter(Boolean);
  const common = esperados.filter((t) => lidos.includes(t)).length;
  return {
    sample_rate: R,
    fps: 30,
    samples_per_frame: SAMPLES_PER_FRAME,
    source,
    word_count: words.length,
    canonical_tokens: tokens,
    lexical: {
      ok: esperados.length ? common / esperados.length >= 0.9 : true,
      coverage: esperados.length ? Number((common / esperados.length).toFixed(4)) : 1,
      expected: esperados.length,
      read: lidos.length
    },
    words
  };
}

module.exports = {buildPalavras, canonicalTokens, fromWhisperWords, R, SAMPLES_PER_FRAME};
