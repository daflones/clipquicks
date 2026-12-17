const fs = require('node:fs');
const path = require('node:path');
const {run} = require('./voice');

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.mkv', '.webm', '.m4v']);
const AUDIO_EXTENSIONS = new Set(['.wav', '.mp3', '.aac', '.m4a', '.ogg']);

function workspaceRoot() {
  return path.resolve(__dirname, '..', '..');
}

function localRoots() {
  return {
    brutos: path.join(workspaceRoot(), 'videos brutos'),
    referencias: path.join(workspaceRoot(), 'referencias'),
    exportacao: path.join(workspaceRoot(), 'exportação')
  };
}

function isInside(file, root) {
  const relative = path.relative(root, file);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function safeResolveInside(inputPath) {
  const roots = Object.values(localRoots()).filter((root) => fs.existsSync(root)).map((root) => fs.realpathSync(root));
  const resolved = path.resolve(inputPath);
  const real = fs.existsSync(resolved) ? fs.realpathSync(resolved) : resolved;
  if (!roots.some((root) => isInside(real, root) || real === root)) {
    throw new Error('Caminho fora das pastas autorizadas de brutos, referências ou exportação.');
  }
  return real;
}

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (VIDEO_EXTENSIONS.has(path.extname(entry.name).toLowerCase()) || AUDIO_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
  return files;
}

async function probeMediaFile(file) {
  try {
    const {stdout} = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
    const meta = JSON.parse(stdout);
    const video = (meta.streams || []).find((stream) => stream.codec_type === 'video');
    const audio = (meta.streams || []).find((stream) => stream.codec_type === 'audio');
    return {
      duration: Number(meta.format?.duration || 0),
      width: video?.width || null,
      height: video?.height || null,
      fps: video?.avg_frame_rate || null,
      videoCodec: video?.codec_name || null,
      audioCodec: audio?.codec_name || null,
      hasAudio: Boolean(audio)
    };
  } catch (error) {
    return {probeError: error.message};
  }
}

async function listLocalMedia() {
  const roots = localRoots();
  const groups = [];
  for (const role of ['brutos', 'referencias']) {
    const root = roots[role];
    const files = walk(root);
    groups.push({
      role,
      root,
      exists: fs.existsSync(root),
      files: await Promise.all(files.map(async (file) => ({
        path: file,
        name: path.basename(file),
        bytes: fs.statSync(file).size,
        type: VIDEO_EXTENSIONS.has(path.extname(file).toLowerCase()) ? 'video' : 'audio',
        metadata: await probeMediaFile(file)
      })))
    });
  }
  return {roots, groups};
}

module.exports = {listLocalMedia, localRoots, probeMediaFile, safeResolveInside};
