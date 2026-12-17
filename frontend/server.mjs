// Servidor do frontend em produção: serve dist/ e encaminha rotas de API
// para o backend interno do EasyPanel (BACKEND_INTERNAL_URL). Zero dependências.
import {createServer} from 'node:http';
import {createReadStream, existsSync} from 'node:fs';
import {stat} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const DIST = fileURLToPath(new URL('./dist', import.meta.url));
const BACKEND = String(process.env.BACKEND_INTERNAL_URL || 'http://localhost:4100').replace(/\/+$/, '');
const PORT = Number(process.env.PORT || 3000);
const PROXY_PREFIXES = ['/api', '/exports', '/generated', '/jobs', '/healthz'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon'
};

async function proxy(req, res) {
  const url = BACKEND + req.url;
  const headers = {...req.headers};
  delete headers.host;
  delete headers['content-length'];
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : req;
  try {
    const upstream = await fetch(url, {method: req.method, headers, body, duplex: body ? 'half' : undefined, redirect: 'manual'});
    res.writeHead(upstream.status, Object.fromEntries(upstream.headers.entries()));
    if (upstream.body) {
      const reader = upstream.body.getReader();
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
    }
    res.end();
  } catch {
    res.writeHead(502, {'content-type': 'application/json'});
    res.end(JSON.stringify({error: 'backend indisponível'}));
  }
}

createServer(async (req, res) => {
  const pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  if (PROXY_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'))) {
    return proxy(req, res);
  }
  let file = normalize(join(DIST, pathname));
  if (!file.startsWith(normalize(DIST))) {
    res.writeHead(403).end('forbidden');
    return;
  }
  if (!existsSync(file) || (await stat(file)).isDirectory()) {
    file = join(DIST, 'index.html'); // fallback SPA
  }
  res.writeHead(200, {'content-type': MIME[extname(file)] || 'application/octet-stream'});
  createReadStream(file).pipe(res);
}).listen(PORT, () => {
  console.log(`ClipQuick frontend em http://0.0.0.0:${PORT} → API ${BACKEND}`);
});
