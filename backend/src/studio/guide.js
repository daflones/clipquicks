// Guia de leitura: dita à pessoa exatamente como falar cada linha antes de gravar.
// Determinístico a partir do roteiro — nenhum tempo é inventado sem o take medido.

const TARGET_WPM = 132; // referência do estúdio: 128–146 palavras/min

function pauseAfterMs(text) {
  const t = String(text || '').trim();
  if (/…|\.{3}$/.test(t)) return 500;
  if (/[!?…]$/.test(t)) return 420;
  if (/\.$/.test(t)) return 300;
  if (/[,;:]$/.test(t)) return 160;
  return 140;
}

function emphasisWords(text) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const scored = words
    .map((word, index) => ({
      word: word.replace(/[^\p{L}\p{N}'-]/gu, ''),
      index,
      // caixa alta intencional, termos carregados de sentido no fim da frase, nomes próprios
      score: (/^\p{Lu}[\p{Lu}\p{N}]{2,}$/u.test(word) ? 3 : 0)
        + (index >= words.length - 3 ? 1 : 0)
        + (/^\p{Lu}\p{Ll}{4,}/u.test(word) ? 1 : 0)
        + (word.length >= 10 ? 1 : 0)
    }))
    .filter((item) => item.word && item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return [...new Set(scored.map((item) => item.word))].slice(0, 4);
}

function hardWords(text) {
  return String(text || '')
    .split(/\s+/)
    .filter((word) => /[çãõáéíóúâêô]/i.test(word) && word.length >= 8)
    .map((word) => word.replace(/[^\p{L}\p{N}'-]/gu, ''))
    .filter(Boolean)
    .slice(0, 3);
}

function lineInstruction(line, speaker) {
  const parts = [];
  if (line.delivery) parts.push(`Leia em tom ${line.delivery}.`);
  if (/[?]$/.test(line.text.trim())) parts.push('É pergunta: deixe a pessoa formular a hipótese — não peça confirmação.');
  if (/[…]$/.test(line.text.trim())) parts.push('A reticência pede ar antes da próxima frase.');
  const emphasis = emphasisWords(line.text);
  if (emphasis.length) parts.push(`Dê presença a ${emphasis.map((w) => `“${w}”`).join(', ')}.`);
  const hard = hardWords(line.text);
  if (hard.length) parts.push(`Articule bem ${hard.map((w) => `“${w}”`).join(', ')}.`);
  if (speaker) parts.push(`Personagem: ${speaker.name || speaker.id}${speaker.voiceDescription ? ` — ${speaker.voiceDescription}` : ''}.`);
  return parts.join(' ');
}

// Monta o guia completo de leitura para gravação da própria voz.
function buildReadingGuide(project) {
  const script = project.script || {};
  const dialogue = Array.isArray(script.dialogue) ? script.dialogue : [];
  const speakers = new Map((script.characters || []).map((c) => [c.id, c]));
  const lines = dialogue.filter((line) => String(line.text || '').trim()).map((line, index) => {
    const speaker = speakers.get(line.speakerId);
    const words = line.text.split(/\s+/).filter(Boolean).length;
    const estSeconds = words / (TARGET_WPM / 60);
    const pause = pauseAfterMs(line.text);
    return {
      index,
      sceneId: line.sceneId,
      speaker: speaker?.name || line.speakerId,
      text: line.text,
      delivery: line.delivery || 'natural',
      targetWpm: TARGET_WPM,
      estimatedSeconds: Number(estSeconds.toFixed(1)),
      pauseAfterMs: pause,
      instruction: lineInstruction(line, speaker)
    };
  });
  const totalSeconds = lines.reduce((sum, l) => sum + l.estimatedSeconds + l.pauseAfterMs / 1000, 0);
  const warnings = [];
  if (totalSeconds > project.durationSeconds * 0.92) {
    warnings.push(`Leitura estimada em ${totalSeconds.toFixed(0)} s, perto do limite de ${project.durationSeconds}s — considere cortar falas no roteiro.`);
  }
  return {
    title: project.title,
    mode: 'leitura-dirigida',
    targetWpm: TARGET_WPM,
    estimatedSeconds: Number(totalSeconds.toFixed(1)),
    notes: [
      `Fale entre 128 e 146 palavras por minuto, incluindo pausas. Não comprima sílabas para caber.`,
      'Siga a entrega indicada em cada linha; a edição corta sobre o tempo real da sua leitura.',
      'Grave em ambiente silencioso, uma tomada contínua, sem música de fundo.'
    ],
    lines,
    warnings,
    provider: 'guia-deterministico'
  };
}

module.exports = {buildReadingGuide, TARGET_WPM};
