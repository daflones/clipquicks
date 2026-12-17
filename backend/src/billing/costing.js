const DURATION_PRESETS = Object.freeze({
  motion_30: {seconds: 30, kind: 'motion', label: 'Motion de 30 segundos'},
  motion_60: {seconds: 60, kind: 'motion', label: 'Motion de 60 segundos'},
  motion_120: {seconds: 120, kind: 'motion', label: 'Motion de 2 minutos'},
  motion_360: {seconds: 360, kind: 'motion', label: 'Motion de 6 minutos'},
  long_600: {seconds: 600, kind: 'long-form', label: 'Vídeo de 10 minutos'},
  long_1200: {seconds: 1200, kind: 'long-form', label: 'Vídeo de 20 minutos'}
});

const CONTENT_MODES = Object.freeze([
  {id: 'motion-from-idea', label: 'Motion do zero'},
  {id: 'edit-raw', label: 'Editar vídeo bruto'},
  {id: 'vlog', label: 'Vlog'},
  {id: 'tutorial', label: 'Tutorial'},
  {id: 'commentary', label: 'Vídeo de comentário'},
  {id: 'social-cut', label: 'Cortes para redes sociais'}
]);

function envNumber(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function round(value, digits = 4) {
  return Number(Number(value || 0).toFixed(digits));
}

function calculateCost(input = {}) {
  const preset = DURATION_PRESETS[input.durationPreset] || DURATION_PRESETS.motion_30;
  const seconds = preset.seconds;
  const minutes = seconds / 60;
  const voiceMode = input.voiceMode === 'ai' ? 'ai' : 'own';
  const elevenLabsBilling = input.elevenLabsBilling === 'byok' ? 'byok' : 'platform';
  const soundtrack = input.soundtrack !== false;
  const soundEffects = input.soundEffects !== false;
  const characters = voiceMode === 'ai' ? Math.ceil(seconds * envNumber('ESTIMATED_TTS_CHARS_PER_SECOND', 15)) : 0;
  const sfxCount = soundEffects ? Math.max(2, Math.ceil(seconds / 12)) : 0;

  const items = [
    {id: 'creative-ai', label: 'Roteiro, direção e revisão por IA', provider: 'platform', costUsd: minutes * envNumber('COST_USD_CREATIVE_AI_PER_MINUTE', 0.018)},
    {id: 'render', label: 'Processamento e render', provider: 'platform', costUsd: minutes * envNumber('COST_USD_RENDER_PER_OUTPUT_MINUTE', preset.kind === 'motion' ? 0.12 : 0.06)},
    {id: 'storage', label: 'Armazenamento e entrega', provider: 'platform', costUsd: minutes * envNumber('COST_USD_STORAGE_DELIVERY_PER_MINUTE', 0.008)}
  ];

  if (voiceMode === 'ai') {
    items.push({id: 'tts', label: 'Narração ElevenLabs', provider: 'elevenlabs', waivedByByok: elevenLabsBilling === 'byok', units: characters, unit: 'caracteres', costUsd: characters / 1000 * envNumber('ELEVENLABS_TTS_USD_PER_1K_CHARS', 0.3)});
  }
  if (soundEffects) {
    items.push({id: 'sfx', label: 'Efeitos sonoros ElevenLabs', provider: 'elevenlabs', waivedByByok: elevenLabsBilling === 'byok', units: sfxCount, unit: 'efeitos', costUsd: sfxCount * envNumber('ELEVENLABS_SFX_USD_PER_GENERATION', 0.08)});
  }
  if (soundtrack) {
    items.push({id: 'music', label: 'Trilha Eleven Music', provider: 'elevenlabs', waivedByByok: elevenLabsBilling === 'byok', units: minutes, unit: 'minutos', costUsd: minutes * envNumber('ELEVENLABS_MUSIC_USD_PER_MINUTE', 0.33)});
  }

  const billableItems = items.map((item) => ({...item, billedCostUsd: item.waivedByByok ? 0 : item.costUsd}));
  const providerCostUsd = billableItems.reduce((sum, item) => sum + item.billedCostUsd, 0);
  const riskBuffer = envNumber('COST_RISK_BUFFER_PERCENT', 20) / 100;
  const margin = envNumber('SALE_MARGIN_PERCENT', 45) / 100;
  const fixedBrl = envNumber('SALE_FIXED_FEE_BRL', 0.75);
  const usdBrl = envNumber('USD_BRL_RATE', 5.5);
  const bufferedCostBrl = providerCostUsd * usdBrl * (1 + riskBuffer);
  const saleBrl = bufferedCostBrl / Math.max(0.05, 1 - margin) + fixedBrl;
  const brlPerCredit = envNumber('BRL_PER_CREDIT', 0.1);
  const credits = Math.max(1, Math.ceil(saleBrl / brlPerCredit));

  return {
    durationPreset: input.durationPreset || 'motion_30',
    seconds,
    kind: preset.kind,
    voiceMode,
    elevenLabsBilling,
    items: billableItems.map((item) => ({...item, costUsd: round(item.costUsd), billedCostUsd: round(item.billedCostUsd)})),
    providerCostUsd: round(providerCostUsd),
    bufferedCostBrl: round(bufferedCostBrl, 2),
    saleBrl: round(saleBrl, 2),
    credits,
    assumptions: {usdBrl, riskBufferPercent: riskBuffer * 100, marginPercent: margin * 100, brlPerCredit},
    note: elevenLabsBilling === 'byok'
      ? 'Voz, efeitos e música da ElevenLabs serão cobrados diretamente pela conta do cliente e não consomem créditos da plataforma.'
      : 'A cotação reserva margem para variação de uso; o consumo final deve ser conciliado após a geração.'
  };
}

function catalog() {
  return {
    durationPresets: Object.entries(DURATION_PRESETS).map(([id, value]) => ({id, ...value})),
    contentModes: CONTENT_MODES,
    voiceModes: [
      {id: 'own', label: 'Minha própria voz', advancedPlanRequired: false},
      {id: 'ai', label: 'Voz de IA', advancedPlanRequired: false}
    ],
    elevenLabsBillingModes: [
      {id: 'byok', label: 'Usar minha chave ElevenLabs', upgradeRequired: false},
      {id: 'platform', label: 'Usar créditos da plataforma', upgradeRequired: false}
    ]
  };
}

module.exports = {calculateCost, catalog, DURATION_PRESETS};
