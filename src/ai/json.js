function extractJson(text) {
  const raw = String(text || '').trim();
  if (!raw) throw new Error('A IA respondeu vazio.');
  const withoutFence = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(withoutFence);
  } catch {}
  const first = withoutFence.indexOf('{');
  const last = withoutFence.lastIndexOf('}');
  if (first >= 0 && last > first) {
    return JSON.parse(withoutFence.slice(first, last + 1));
  }
  throw new Error('A IA não retornou JSON válido.');
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function text(value, fallback = '', max = 500) {
  const out = String(value || fallback || '').replace(/\s+/g, ' ').trim();
  return out.slice(0, max);
}

function number(value, fallback, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

module.exports = {extractJson, asArray, text, number};
