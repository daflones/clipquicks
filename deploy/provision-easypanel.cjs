// Provisiona o ClipQuick no EasyPanel via API pública (>=2.33, paths achatados).
// Lê segredos do backend/.env local — nunca imprime valores.
//
//   node deploy/provision-easypanel.cjs           → configura tudo e dispara deploys
//   node deploy/provision-easypanel.cjs --no-deploy → só configura (sem deploy)
// .env manual — sem dependência de dotenv no repo raiz
const envPath = require('node:path').resolve(__dirname, '..', 'backend', '.env');
try {
  for (const line of require('node:fs').readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
  }
} catch {}

const epUrl = (process.env.EASYPANEL_URL || '').trim().replace(/\/+$/, '');
const epTok = (process.env.EASYPANEL_API_TOKEN || '').trim();
const PROJECT = 'clipquick';
const FRONTEND_HOST = 'clipquick-frontend.olhtng.easypanel.host';
const doDeploy = !process.argv.includes('--no-deploy');

if (!epUrl || !epTok) { console.error('Faltam EASYPANEL_URL/EASYPANEL_API_TOKEN'); process.exit(1); }

async function api(op, body, method = 'POST') {
  const url = method === 'GET'
    ? `${epUrl}/api/${op}?${new URLSearchParams(body)}`
    : `${epUrl}/api/${op}`;
  const res = await fetch(url, {
    method,
    headers: {Authorization: `Bearer ${epTok}`, 'content-type': 'application/json'},
    body: method === 'POST' ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000)
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text.slice(0, 300); }
  return {status: res.status, data};
}

function envGet(key) {
  return process.env[key] || '';
}

(async () => {
  const report = [];
  const step = async (label, fn) => {
    const r = await fn();
    const ok = r.status >= 200 && r.status < 300;
    report.push(`${ok ? 'OK ' : 'FALHOU'} ${label} [${r.status}]${ok ? '' : ' → ' + JSON.stringify(r.data).slice(0, 220)}`);
    return {ok, ...r};
  };

  // 1. Fontes: repo clipquicks, branches próprias com Dockerfile na raiz
  await step('source backend → daflones/clipquicks@backend', () => api('updateAppSourceGithub', {
    projectName: PROJECT, serviceName: 'backend',
    owner: 'daflones', repo: 'clipquicks', ref: 'backend', path: '/', commitStatus: false
  }));
  await step('source frontend → daflones/clipquicks@frontend', () => api('updateAppSourceGithub', {
    projectName: PROJECT, serviceName: 'frontend',
    owner: 'daflones', repo: 'clipquicks', ref: 'frontend', path: '/', commitStatus: false
  }));

  // 2. Domínio público do frontend (backend fica interno — proxy /api)
  const domList = await api('listDomains', {projectName: PROJECT, serviceName: 'frontend'}, 'GET').catch(() => ({data: []}));
  const existing = JSON.stringify(domList.data || {});
  if (!existing.includes(FRONTEND_HOST)) {
    await step(`domínio ${FRONTEND_HOST}`, () => api('createDomain', {
      id: '',
      certificateResolver: '',
      host: FRONTEND_HOST,
      https: true,
      internalProtocol: 'http',
      middlewares: [],
      path: '/',
      port: 3000,
      wildcard: false,
      destinationType: 'service',
      serviceDestination: {projectName: PROJECT, serviceName: 'frontend', port: 3000, protocol: 'http', path: '/'}
    }));
  } else {
    report.push('OK  domínio frontend já existia');
  }

  // 3. Envs — updateEnv substitui TUDO: enviar o conjunto completo
  const backendEnv = [
    'NODE_ENV=production',
    'PORT=4100',
    `APP_ORIGIN=https://${FRONTEND_HOST}`,
    `CORS_ORIGINS=https://${FRONTEND_HOST}`,
    'CLIPQUICK_AUDIO_PYTHON=python3',
    'CLIPQUICK_EXPORT_DIR=/data/exports',
    'CLIPQUICK_RENDER_CONCURRENCY=4',
    `OPENROUTER_API_KEY=${envGet('OPENROUTER_API_KEY')}`,
    `OPENROUTER_VISION_MODEL=${envGet('OPENROUTER_VISION_MODEL') || 'google/gemini-2.5-flash-lite'}`,
    `OPENROUTER_TEXT_MODEL=${envGet('OPENROUTER_TEXT_MODEL') || 'google/gemini-2.5-flash-lite'}`,
    `OPENROUTER_PLANNER_MODEL=${envGet('OPENROUTER_PLANNER_MODEL') || 'openai/gpt-4.1-mini'}`,
    `OPENROUTER_CRITIQUE_MODEL=${envGet('OPENROUTER_CRITIQUE_MODEL') || 'openai/gpt-4.1-mini'}`,
    `ELEVENLABS_API_KEY=${envGet('ELEVENLABS_API_KEY')}`,
    `ELEVENLABS_VOICE_ID=${envGet('ELEVENLABS_VOICE_ID') || '21m00Tcm4TlvDq8ikWAM'}`,
    `ELEVENLABS_MODEL_ID=${envGet('ELEVENLABS_MODEL_ID') || 'eleven_multilingual_v2'}`,
    `CLIPQUICK_TTS_FORMAT=${envGet('CLIPQUICK_TTS_FORMAT') || 'mp3_44100_128'}`,
    `CLIPQUICK_MUSIC_FORMAT=${envGet('CLIPQUICK_MUSIC_FORMAT') || 'mp3_44100_128'}`,
    `CREDENTIALS_MASTER_KEY=${envGet('CREDENTIALS_MASTER_KEY')}`,
    `EDGE_TTS_VOICE=${envGet('EDGE_TTS_VOICE') || 'pt-BR-AntonioNeural'}`,
    'EDGE_TTS_RATE=+4%'
  ].filter((line) => !line.endsWith('=')).join('\n');

  await step('env backend (completo, segredos omitidos do log)', () => api('updateAppEnv', {
    projectName: PROJECT, serviceName: 'backend', env: backendEnv
  }));

  const frontendEnv = [
    'NODE_ENV=production',
    'PORT=3000',
    'BACKEND_INTERNAL_URL=http://clipquick_backend:4100'
  ].join('\n');
  await step('env frontend', () => api('updateAppEnv', {
    projectName: PROJECT, serviceName: 'frontend', env: frontendEnv
  }));

  // 4. Volume persistente para exportações do backend
  const mounts = await api('listMounts', {projectName: PROJECT, serviceName: 'backend'}, 'GET').catch(() => ({data: []}));
  if (!JSON.stringify(mounts.data || {}).includes('/data/exports')) {
    await step('mount /data/exports (volume)', () => api('createMount', {
      projectName: PROJECT, serviceName: 'backend',
      values: {type: 'volume', mountPath: '/data/exports', name: 'clipquick-exports'}
    }));
  } else {
    report.push('OK  mount /data/exports já existia');
  }

  // 5. Deploys
  if (doDeploy) {
    await step('deploy backend disparado', () => api('deployAppService', {projectName: PROJECT, serviceName: 'backend', forceRebuild: true}));
    await step('deploy frontend disparado', () => api('deployAppService', {projectName: PROJECT, serviceName: 'frontend', forceRebuild: true}));
  } else {
    report.push('-- deploy não disparado (--no-deploy)');
  }

  console.log(report.join('\n'));
})();
