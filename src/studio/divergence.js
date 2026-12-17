// Conferência lexical: o que a pessoa falou vs. o roteiro combinado.
// LCS determinístico — nenhuma inferência inventada.

function normToken(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function tokenize(text) {
  return String(text || '').split(/\s+/).map(normToken).filter(Boolean);
}

// Diferença por edição mínima entre duas sequências de tokens (DP Levenshtein).
function diffTokens(expected, read) {
  const n = expected.length;
  const m = read.length;
  const dp = Array.from({length: n + 1}, (_, i) => {
    const row = new Array(m + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 1; j <= m; j += 1) dp[0][j] = j;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (expected[i - 1] === read[j - 1] ? 0 : 1)
      );
    }
  }
  const missing = [];
  const extra = [];
  const substitutions = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expected[i - 1] === read[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      i -= 1; j -= 1;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      substitutions.push({expected: expected[i - 1], read: read[j - 1]});
      i -= 1; j -= 1;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      missing.push(expected[i - 1]);
      i -= 1;
    } else {
      extra.push(read[j - 1]);
      j -= 1;
    }
  }
  missing.reverse();
  extra.reverse();
  substitutions.reverse();
  return {missing, extra, substitutions, distance: dp[n][m]};
}

function checkDivergence(scriptLines, transcriptText) {
  const expected = (scriptLines || []).flatMap((line) => tokenize(line.text));
  const read = tokenize(transcriptText);
  if (!expected.length) {
    return {ok: false, reason: 'roteiro vazio', coverage: 0};
  }
  if (!read.length) {
    return {ok: false, reason: 'transcrição vazia', coverage: 0, missing: expected.slice(0, 40)};
  }
  const {missing, extra, substitutions, distance} = diffTokens(expected, read);
  const coverage = Math.max(0, 1 - distance / expected.length);
  return {
    ok: coverage >= 0.9,
    coverage: Number(coverage.toFixed(4)),
    expectedWords: expected.length,
    readWords: read.length,
    missing: missing.slice(0, 40),
    extra: extra.slice(0, 40),
    substitutions: substitutions.slice(0, 40),
    note: coverage >= 0.98
      ? 'Leitura conferida contra o roteiro.'
      : coverage >= 0.9
        ? 'Leitura próxima do roteiro com desvios pontuais — revisar os itens listados.'
        : 'A leitura diverge bastante do roteiro combinado. Regrave seguindo o guia ou ajuste o roteiro para o que foi dito.'
  };
}

module.exports = {checkDivergence, diffTokens, normToken, tokenize};
