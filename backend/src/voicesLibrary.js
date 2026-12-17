// Vozes ElevenLabs: preview auditável (proxy + cache local, sem gastar
// créditos — usa o preview_url oficial da voz) e busca na biblioteca
// compartilhada (milhares de vozes da comunidade, filtráveis).
const fs = require('node:fs');
const path = require('node:path');
const {getElevenLabsKey, listElevenLabsVoices} = require('./settings/credentials');

const PREVIEW_DIR = path.resolve(__dirname, '..', 'public', 'generated', 'vozes');

function apiKey() {
  const key = getElevenLabsKey();
  if (!key) throw new Error('Configure uma chave ElevenLabs primeiro.');
  return key;
}

// Baixa o preview oficial da voz uma única vez e serve do cache local.
async function previewVoice(voiceId) {
  const out = path.join(PREVIEW_DIR, `${voiceId}.mp3`);
  if (fs.existsSync(out) && fs.statSync(out).size > 5000) {
    return {url: `/generated/vozes/${voiceId}.mp3`, cached: true};
  }
  const voices = await listElevenLabsVoices();
  const voice = voices.find((item) => item.id === voiceId);
  if (!voice) throw new Error('Voz não encontrada na sua conta ElevenLabs.');
  if (!voice.previewUrl) throw new Error('Essa voz não tem amostra de preview disponível.');
  const response = await fetch(voice.previewUrl);
  if (!response.ok) throw new Error(`Preview indisponível (${response.status}).`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 5000) throw new Error('Amostra de preview veio vazia.');
  fs.mkdirSync(PREVIEW_DIR, {recursive: true});
  fs.writeFileSync(out, buffer);
  return {url: `/generated/vozes/${voiceId}.mp3`, cached: false, name: voice.name};
}

// Biblioteca compartilhada da ElevenLabs — vozes da comunidade além das 31 da conta.
async function searchLibrary({search = '', language = 'pt', gender = '', age = '', accent = '', pageSize = 24} = {}) {
  const params = new URLSearchParams();
  params.set('page_size', String(Math.min(100, Math.max(1, pageSize))));
  if (search) params.set('search', search);
  if (language) params.set('language', language);
  if (gender) params.set('gender', gender);
  if (age) params.set('age', age);
  if (accent) params.set('accent', accent);
  const response = await fetch(`https://api.elevenlabs.io/v1/shared-voices?${params}`, {
    headers: {'xi-api-key': apiKey()}
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Biblioteca de vozes respondeu ${response.status}.`);
  return {
    hasMore: Boolean(payload.has_more),
    voices: (payload.voices || []).map((voice) => ({
      id: voice.voice_id,
      publicUserId: voice.public_owner_id || null,
      name: voice.name,
      accent: voice.accent || null,
      gender: voice.gender || null,
      age: voice.age || null,
      descriptive: voice.descriptive || null,
      useCase: voice.use_case || null,
      category: voice.category || null,
      language: voice.language || null,
      usage: {characters1y: voice.played_not_started_count ?? null, clonedBy: voice.cloned_by_count ?? null},
      rate: voice.rate ?? null,
      free: Boolean(voice.free),
      previewUrl: voice.preview_url || null,
      library: true
    }))
  };
}

module.exports = {previewVoice, searchLibrary};
