const fs = require('node:fs');
const path = require('node:path');
const {getElevenLabsKey} = require('../settings/credentials');

function requireKey(apiKey) {
  const key = apiKey || getElevenLabsKey();
  if (!key) throw new Error('Configure uma chave ElevenLabs nas Configurações.');
  return key;
}

async function responseAudio(response, outFile, provider) {
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`${provider} respondeu ${response.status}: ${detail.slice(0, 240)}`);
  }
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  fs.writeFileSync(outFile, Buffer.from(await response.arrayBuffer()));
  return {
    file: outFile,
    bytes: fs.statSync(outFile).size,
    characterCost: Number(response.headers.get('character-cost') || 0) || null
  };
}

async function generateSoundEffect({prompt, durationSeconds, loop = false, outFile, apiKey}) {
  const text = String(prompt || '').trim().slice(0, 450);
  if (!text) throw new Error('Descreva o efeito sonoro.');
  const duration = Math.min(30, Math.max(0.5, Number(durationSeconds || 3)));
  const response = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST',
    headers: {'xi-api-key': requireKey(apiKey), 'content-type': 'application/json', accept: 'audio/mpeg'},
    body: JSON.stringify({text, loop: Boolean(loop), duration_seconds: duration, prompt_influence: 0.35, model_id: 'eleven_text_to_sound_v3'})
  });
  return {...await responseAudio(response, outFile, 'ElevenLabs Sound Effects'), provider: 'elevenlabs-sfx-v3', durationSeconds: duration};
}

async function generateMusic({prompt, durationSeconds, outFile, apiKey}) {
  const text = String(prompt || '').trim().slice(0, 4100);
  if (!text) throw new Error('Descreva a trilha.');
  const duration = Math.min(600, Math.max(3, Number(durationSeconds || 30)));
  const response = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_48000_192', {
    method: 'POST',
    headers: {'xi-api-key': requireKey(apiKey), 'content-type': 'application/json', accept: 'audio/mpeg'},
    body: JSON.stringify({prompt: text, music_length_ms: Math.round(duration * 1000), model_id: 'music_v2_5', force_instrumental: true})
  });
  return {...await responseAudio(response, outFile, 'Eleven Music'), provider: 'eleven-music-v2.5', durationSeconds: duration};
}

module.exports = {generateMusic, generateSoundEffect};
