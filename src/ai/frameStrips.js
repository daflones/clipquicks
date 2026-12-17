// Grades de quadros extraídas por ffmpeg — entrada visual para modelos que não
// aceitam vídeo nativo (GPT-4.1 etc.). Cada grade é um tile 3x3 em ordem
// cronológica (esquerda→direita, cima→baixo). Módulo compartilhado para evitar
// dependência circular entre creativePlan.js e references.js.
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {windowsHide: true});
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

async function probeMedia(file) {
  const {stdout} = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  return JSON.parse(stdout);
}

async function frameStrip(videoPath, out, {duration, tiles = 9} = {}) {
  if (fs.existsSync(out) && fs.statSync(out).size > 20000) return out;
  const seconds = duration || 15;
  const fps = (tiles / seconds).toFixed(4);
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-i', videoPath,
    '-vf', `fps=${fps},scale=400:-2,tile=3x3`,
    '-frames:v', '1', '-q:v', '3', out
  ]);
  if (!fs.existsSync(out) || fs.statSync(out).size < 10000) throw new Error('grade de quadros não gerada');
  return out;
}

async function videoStrips(videoPath, workDir, baseName) {
  const metadata = await probeMedia(videoPath);
  const duration = Number(metadata.format?.duration || 15);
  const strips = [];
  fs.mkdirSync(workDir, {recursive: true});
  if (duration <= 34) {
    const out = path.join(workDir, `${baseName}-strip.jpg`);
    strips.push(await frameStrip(videoPath, out, {duration}));
  } else {
    // Vídeo longo: três janelas (abertura, meio, final), uma grade por janela.
    for (const [label, start] of [['inicio', 0], ['meio', duration / 2 - 7.5], ['fim', duration - 15]]) {
      const out = path.join(workDir, `${baseName}-${label}.jpg`);
      const windowSeconds = 15;
      if (!fs.existsSync(out) || fs.statSync(out).size < 20000) {
        const fps = (9 / windowSeconds).toFixed(4);
        await run('ffmpeg', [
          '-hide_banner', '-loglevel', 'error', '-y',
          '-ss', Math.max(0, start).toFixed(2), '-i', videoPath, '-t', String(windowSeconds),
          '-vf', `fps=${fps},scale=400:-2,tile=3x3`,
          '-frames:v', '1', '-q:v', '3', out
        ]);
      }
      if (fs.existsSync(out)) strips.push(out);
    }
  }
  return {strips, duration};
}

module.exports = {frameStrip, videoStrips, probeMedia};
