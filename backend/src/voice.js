const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {getElevenLabsKey} = require('./settings/credentials');

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {windowsHide: true, ...options});
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({stdout, stderr});
      else reject(new Error(stderr || stdout || `${command} saiu com código ${code}`));
    });
  });
}

function writeSilentWav(file, seconds = 1, sampleRate = 44100) {
  const frames = Math.max(1, Math.floor(seconds * sampleRate));
  const dataSize = frames * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  fs.writeFileSync(file, buffer);
}

async function synthesizeWithElevenLabs(text, outFile, options = {}) {
  const apiKey = options.apiKey || getElevenLabsKey();
  if (!apiKey) return false;
  const voiceId = options.voiceId || process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'content-type': 'application/json',
      accept: 'audio/mpeg'
    },
    body: JSON.stringify({
      text,
      model_id: options.modelId || process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
      voice_settings: {stability: 0.45, similarity_boost: 0.82, style: 0.28, use_speaker_boost: true}
    })
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`ElevenLabs respondeu ${response.status}: ${detail.slice(0, 180)}`);
  }
  fs.writeFileSync(outFile, Buffer.from(await response.arrayBuffer()));
  return true;
}

async function synthesizeWithEdgeTts(text, outFile) {
  await run('python', [
    '-m', 'edge_tts',
    '--voice', process.env.EDGE_TTS_VOICE || 'pt-BR-AntonioNeural',
    '--rate', process.env.EDGE_TTS_RATE || '+4%',
    '--text', text,
    '--write-media', outFile
  ], {shell: false});
  return fs.existsSync(outFile) && fs.statSync(outFile).size > 1000;
}

async function synthesizeWithWindowsVoice(text, outFile) {
  if (process.platform !== 'win32') return false;
  const script = path.resolve(__dirname, '..', 'scripts', 'speak.ps1');
  await run('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy', 'Bypass',
    '-File', script,
    '-OutFile', outFile,
    '-Text', text,
    '-Voice', process.env.CLIPQUICK_WINDOWS_VOICE || 'Microsoft Maria Desktop',
    '-Rate', process.env.CLIPQUICK_WINDOWS_VOICE_RATE || '-1'
  ], {shell: false});
  return fs.existsSync(outFile) && fs.statSync(outFile).size > 1000;
}

async function synthesizeNarration({text, outDir, baseName, voiceId, apiKey, modelId}) {
  fs.mkdirSync(outDir, {recursive: true});
  const elevenFile = path.join(outDir, `${baseName}.mp3`);
  const windowsFile = path.join(outDir, `${baseName}.wav`);
  const errors = [];

  try {
    if (await synthesizeWithElevenLabs(text, elevenFile, {voiceId, apiKey, modelId})) {
      return {file: elevenFile, provider: 'elevenlabs', generated: true};
    }
  } catch (error) {
    errors.push(`ElevenLabs: ${error.message}`);
  }

  try {
    if (await synthesizeWithEdgeTts(text, elevenFile)) {
      return {file: elevenFile, provider: 'edge-tts-ptbr', generated: true, warnings: errors};
    }
  } catch (error) {
    errors.push(`Edge TTS: ${error.message}`);
  }

  try {
    if (await synthesizeWithWindowsVoice(text, windowsFile)) {
      return {file: windowsFile, provider: 'windows-maria-local', generated: true, warnings: errors};
    }
  } catch (error) {
    errors.push(`Voz local: ${error.message}`);
  }

  const silent = path.join(outDir, `${baseName}-silencio.wav`);
  writeSilentWav(silent, 1);
  return {file: silent, provider: 'silencio-de-seguranca', generated: false, warnings: errors};
}

async function synthesizeDialogue({lines, characters = [], outDir, baseName}) {
  const usable = (lines || []).filter((line) => String(line.text || '').trim());
  if (!usable.length) throw new Error('O roteiro não contém falas para narrar.');
  const characterMap = new Map(characters.map((character) => [character.id, character]));
  const parts = [];
  const warnings = [];
  for (let index = 0; index < usable.length; index += 1) {
    const line = usable[index];
    const character = characterMap.get(line.speakerId) || {};
    const result = await synthesizeNarration({
      text: line.text,
      outDir,
      baseName: `${baseName}-fala-${String(index + 1).padStart(3, '0')}`,
      voiceId: character.voiceId || undefined
    });
    if (!result.generated) throw new Error(`Não foi possível gerar a fala ${index + 1}. ${result.warnings?.join(' | ') || ''}`);
    warnings.push(...(result.warnings || []));
    parts.push({...result, speakerId: line.speakerId, text: line.text});
  }
  if (parts.length === 1) return {...parts[0], parts, warnings};
  const outFile = path.join(outDir, `${baseName}.mp3`);
  const args = ['-hide_banner', '-loglevel', 'error', '-y'];
  for (const part of parts) args.push('-i', part.file);
  const filters = parts.map((_, index) => `[${index}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=mono[a${index}]`).join(';');
  const inputs = parts.map((_, index) => `[a${index}]`).join('');
  args.push('-filter_complex', `${filters};${inputs}concat=n=${parts.length}:v=0:a=1[out]`, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', outFile);
  await run('ffmpeg', args);
  return {file: outFile, provider: [...new Set(parts.map((part) => part.provider))].join('+'), generated: true, parts, warnings};
}

module.exports = {synthesizeDialogue, synthesizeNarration, synthesizeWithElevenLabs, writeSilentWav, run};
