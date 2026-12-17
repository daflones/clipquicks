const {spawn} = require('node:child_process');

function runBinary(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {windowsHide: true});
    const chunks = [];
    let stderr = '';
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(Buffer.concat(chunks));
      else reject(new Error(stderr || `${command} saiu com código ${code}`));
    });
  });
}

async function analyzeAudioEnvelope(file, {frames = 450, fps = 30} = {}) {
  const pcm = await runBinary('ffmpeg', [
    '-v', 'error', '-i', file,
    '-vn', '-ac', '1', '-ar', '48000', '-f', 's16le', '-'
  ]);
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  const samplesPerFrame = Math.max(1, Math.floor(48000 / fps));
  const envelope = [];
  let globalPeak = 0.001;
  for (let frame = 0; frame < frames; frame += 1) {
    const start = frame * samplesPerFrame;
    const end = Math.min(samples.length, start + samplesPerFrame);
    let sumSquares = 0;
    let peak = 0;
    const count = Math.max(1, end - start);
    for (let i = start; i < end; i += 1) {
      const normalized = samples[i] / 32768;
      const absolute = Math.abs(normalized);
      sumSquares += normalized * normalized;
      if (absolute > peak) peak = absolute;
    }
    const rms = Math.sqrt(sumSquares / count);
    globalPeak = Math.max(globalPeak, peak, rms * 1.7);
    envelope.push({rms, peak});
  }
  return envelope.map((item, index) => ({
    frame: index,
    rms: Number(Math.min(1, item.rms / globalPeak).toFixed(4)),
    peak: Number(Math.min(1, item.peak / globalPeak).toFixed(4))
  }));
}

module.exports = {analyzeAudioEnvelope};
