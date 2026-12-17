const fs = require('node:fs');
const path = require('node:path');
const {spawn, spawnSync} = require('node:child_process');
const {getElevenLabsKey} = require('../settings/credentials');

const AUDIO_DIR = path.resolve(__dirname, '..', '..', 'audio');

let pythonCmd = null;

function detectPython() {
  if (pythonCmd) return pythonCmd;
  const candidates = [process.env.CLIPQUICK_AUDIO_PYTHON, 'python', 'py', 'python3'].filter(Boolean);
  for (const cmd of candidates) {
    const probe = cmd === 'py'
      ? spawnSync('py', ['-3', '-c', 'import numpy; print(1)'], {windowsHide: true})
      : spawnSync(cmd, ['-c', 'import numpy; print(1)'], {windowsHide: true});
    if (probe.status === 0) {
      pythonCmd = cmd === 'py' ? ['py', ['-3']] : [cmd, []];
      return pythonCmd;
    }
  }
  return null;
}

function sidecarAvailable() {
  return Boolean(detectPython());
}

function runSidecar(subcommand, args, {elevenlabs = false, timeoutMs = 600_000} = {}) {
  const detected = detectPython();
  if (!detected) return Promise.reject(new Error('Python+numpy não encontrado para o motor de áudio.'));
  const [cmd, prefix] = detected;
  const env = {...process.env};
  if (elevenlabs) {
    const key = getElevenLabsKey();
    if (!key) return Promise.reject(new Error('Chave ElevenLabs não configurada.'));
    env.CLIPQUICK_ELEVENLABS_KEY = key;
    delete env.ELEVENLABS_API_KEY;
  }
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, [...prefix, '-m', 'cq_audio', subcommand, ...args], {
      cwd: AUDIO_DIR,
      env,
      windowsHide: true,
      timeout: timeoutMs
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`motor de áudio "${subcommand}" falhou (${code}): ${stderr.slice(-600) || stdout.slice(-600)}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout.trim().split('\n').pop() || '{}'));
      } catch {
        resolve({raw: stdout.slice(-2000)});
      }
    });
  });
}

function ttsWords({jobDir, linesFile, text, voiceId, modelId, execute = true}) {
  const args = ['--job', jobDir];
  if (linesFile) args.push('--lines-file', linesFile);
  else if (text) args.push('--text', text);
  if (voiceId) args.push('--voice-id', voiceId);
  if (modelId) args.push('--model', modelId);
  if (execute) args.push('--execute');
  return runSidecar('tts-words', args, {elevenlabs: true});
}

function alignUpload({jobDir, audioFile, textFile, linesFile, execute = true}) {
  const args = ['--job', jobDir, '--audio', audioFile, '--text-file', textFile];
  if (linesFile) args.push('--lines-file', linesFile);
  if (execute) args.push('--execute');
  return runSidecar('align-upload', args, {elevenlabs: true});
}

function transcribeUpload({jobDir, audioFile, linesFile, execute = true}) {
  const args = ['--job', jobDir, '--audio', audioFile];
  if (linesFile) args.push('--lines-file', linesFile);
  if (execute) args.push('--execute');
  return runSidecar('transcribe', args, {elevenlabs: true});
}

function alignWhisper({jobDir, wordsFile, offsetSecs = 0, linesFile}) {
  const args = ['--job', jobDir, '--words-file', wordsFile, '--offset-secs', String(offsetSecs)];
  if (linesFile) args.push('--lines-file', linesFile);
  return runSidecar('align-whisper', args);
}

function genSfx({jobDir, id, prompt, durationSeconds = 1.0, influence = 0.45, execute = true}) {
  return runSidecar('sfx', [
    '--job', jobDir, '--id', id, '--prompt', prompt,
    '--duration', String(durationSeconds), '--influence', String(influence),
    ...(execute ? ['--execute'] : [])
  ], {elevenlabs: true});
}

function genMusic({jobDir, promptFile, lengthMs, execute = true}) {
  return runSidecar('music', [
    '--job', jobDir, '--prompt-file', promptFile, '--length-ms', String(lengthMs),
    ...(execute ? ['--execute'] : [])
  ], {elevenlabs: true});
}

function mixPackage({jobDir, filmSeconds}) {
  const args = ['--job', jobDir];
  if (filmSeconds) args.push('--film-seconds', String(filmSeconds));
  return runSidecar('mix', args);
}

module.exports = {alignUpload, alignWhisper, genMusic, genSfx, mixPackage, runSidecar, sidecarAvailable, transcribeUpload, ttsWords, AUDIO_DIR};
