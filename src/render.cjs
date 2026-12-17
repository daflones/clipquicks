const fs = require('node:fs');
const path = require('node:path');
const {bundle} = require('@remotion/bundler');
const {renderMedia, selectComposition} = require('@remotion/renderer');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    args[key.slice(2)] = argv[i + 1];
    i += 1;
  }
  return args;
}

// Cache persistente do bundle webpack: rebundlar a cada render custava minutos.
// Invalida quando qualquer arquivo de src/remotion muda (mtime+tamanho) ou quando
// o node_modules do backend é reinstalado. Pode forçar com CLIPQUICK_REBUNDLE=1.
function remotionFingerprint() {
  const crypto = require('node:crypto');
  const hash = crypto.createHash('sha256');
  const scan = (dir) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { scan(full); continue; }
      const st = fs.statSync(full);
      hash.update(`${full}:${st.size}:${Math.round(st.mtimeMs)};`);
    }
  };
  scan(path.resolve(__dirname, 'remotion'));
  try {
    const lock = fs.statSync(path.resolve(__dirname, '..', 'node_modules', '@remotion', 'bundler', 'package.json'));
    hash.update(`bundler:${lock.mtimeMs}`);
  } catch {}
  return hash.digest('hex').slice(0, 16);
}

// O bundle copia o public/ no momento do empacotamento — com cache, assets gerados
// depois (narração, sessões de áudio) ficariam fora e o áudio sumiria em silêncio.
// Sincronizamos o public/ para dentro do bundle cacheado antes de cada render:
// cópia barata comparada ao webpack, e os nomes não colidem com os artefatos do bundle.
function syncPublicInto(publicDir, cacheDir) {
  let copied = 0;
  const walk = (src, dst) => {
    for (const entry of fs.readdirSync(src, {withFileTypes: true})) {
      const from = path.join(src, entry.name);
      const to = path.join(dst, entry.name);
      if (entry.isDirectory()) {
        fs.mkdirSync(to, {recursive: true});
        walk(from, to);
        continue;
      }
      const st = fs.statSync(from);
      let needsCopy = true;
      try {
        const cur = fs.statSync(to);
        needsCopy = cur.size !== st.size || cur.mtimeMs < st.mtimeMs - 1;
      } catch {}
      if (needsCopy) {
        fs.copyFileSync(from, to);
        copied += 1;
      }
    }
  };
  if (fs.existsSync(publicDir)) walk(publicDir, cacheDir);
  return copied;
}

async function cachedBundle({entryPoint, publicDir}) {
  const cacheDir = path.resolve(__dirname, '..', '.remotion-bundle');
  const keyFile = path.join(cacheDir, 'cache-key.txt');
  const key = remotionFingerprint();
  const fresh = process.env.CLIPQUICK_REBUNDLE !== '1'
    && fs.existsSync(keyFile)
    && fs.readFileSync(keyFile, 'utf8').trim() === key
    && fs.existsSync(path.join(cacheDir, 'index.html'));
  if (!fresh) {
    const tmp = await bundle({entryPoint, publicDir});
    fs.rmSync(cacheDir, {recursive: true, force: true});
    fs.mkdirSync(cacheDir, {recursive: true});
    fs.cpSync(tmp, cacheDir, {recursive: true});
    fs.writeFileSync(keyFile, key);
    return cacheDir;
  }
  // Remotion 4 serve staticFile() de <bundle>/public/... — o sync precisa
  // espelhar o public/ nesse subdiretório, não na raiz do bundle.
  const copied = syncPublicInto(publicDir, path.join(cacheDir, 'public'));
  if (copied) console.log(`CLIPQUICK_PUBLIC_SYNC ${copied} arquivo(s) novos copiados para o bundle`);
  return cacheDir;
}

async function renderComposition({compositionId, inputProps, outputLocation, jobId, frameRange}) {
  const entryPoint = path.resolve(__dirname, 'remotion', 'index.jsx');
  const publicDir = path.resolve(__dirname, '..', 'public');
  const serveUrl = await cachedBundle({entryPoint, publicDir});
  const common = {
    serveUrl,
    inputProps,
    ...(process.env.CLIPQUICK_CHROMIUM ? {browserExecutable: process.env.CLIPQUICK_CHROMIUM} : {})
  };
  const composition = await selectComposition({...common, id: compositionId});
  fs.mkdirSync(path.dirname(outputLocation), {recursive: true});
  let lastReported = -1;
  await renderMedia({
    ...common,
    composition,
    codec: 'h264',
    crf: 17,
    pixelFormat: 'yuv420p',
    concurrency: Number(process.env.CLIPQUICK_RENDER_CONCURRENCY || 2),
    ...(process.env.CLIPQUICK_GL ? {chromiumOptions: {gl: process.env.CLIPQUICK_GL}} : {}),
    timeoutInMilliseconds: Number(process.env.CLIPQUICK_RENDER_TIMEOUT_MS || 120000),
    outputLocation,
    isProduction: false,
    ...(frameRange ? {frameRange} : {}),
    onProgress: ({progress}) => {
      const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
      if (pct !== lastReported) {
        lastReported = pct;
        console.log(`CLIPQUICK_PROGRESS ${jobId || 'manual'} ${pct}`);
      }
    }
  });
  return {outputLocation, durationInFrames: composition.durationInFrames, fps: composition.fps, width: composition.width, height: composition.height};
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.props || !args.out || !args.composition) {
    throw new Error('Uso: node src/render.cjs --composition PulsoClipQuick --props props.json --out saida.mp4 [--job id]');
  }
  const inputProps = JSON.parse(fs.readFileSync(path.resolve(args.props), 'utf8'));
  const frameRange = args.frames ? args.frames.split('-').map(Number) : null;
  const result = await renderComposition({
    compositionId: args.composition,
    inputProps,
    outputLocation: path.resolve(args.out),
    jobId: args.job,
    ...(frameRange ? {frameRange} : {})
  });
  console.log(`CLIPQUICK_RENDERED ${JSON.stringify(result)}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error && error.stack ? error.stack : error);
    process.exitCode = 1;
  });
}

module.exports = {renderComposition};
