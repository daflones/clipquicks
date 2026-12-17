// Provisionamento EasyPanel via API tRPC (mesmo padrão do seekerai).
// Envs: EASYPANEL_URL, EASYPANEL_API_TOKEN, EASYPANEL_PROJECT
//       EASYPANEL_FRONTEND_SERVICE, EASYPANEL_BACKEND_SERVICE
//
//   node deploy/easypanel.mjs list                     → domínios dos dois serviços
//   node deploy/easypanel.mjs attach <host> [--www]    → anexa host ao frontend
//   node deploy/easypanel.mjs detach <host>
//   node deploy/easypanel.mjs envs                     → tabela de variáveis por serviço

const epUrl = process.env.EASYPANEL_URL?.trim().replace(/\/+$/, '');
const epTok = process.env.EASYPANEL_API_TOKEN?.trim();
const project = process.env.EASYPANEL_PROJECT?.trim() || 'clipquick';
const frontendService = process.env.EASYPANEL_FRONTEND_SERVICE?.trim() || 'frontend';
const backendService = process.env.EASYPANEL_BACKEND_SERVICE?.trim() || 'backend';

if (!epUrl || !epTok) {
  console.error('Faltam EASYPANEL_URL/EASYPANEL_API_TOKEN no ambiente.');
  process.exit(1);
}

const epQ = async (proc, input) =>
  fetch(`${epUrl}/api/trpc/${proc}?input=${encodeURIComponent(JSON.stringify({json: input}))}`, {
    headers: {Authorization: `Bearer ${epTok}`},
    signal: AbortSignal.timeout(15_000)
  }).then((r) => r.json());

const epM = async (proc, input) =>
  fetch(`${epUrl}/api/trpc/${proc}`, {
    method: 'POST',
    headers: {Authorization: `Bearer ${epTok}`, 'content-type': 'application/json'},
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({json: input})
  }).then((r) => r.json());

const unwrap = (payload) => payload?.result?.data?.json ?? payload?.json ?? payload;

async function listDomains(service) {
  const list = unwrap(await epQ('domains.listDomains', {projectName: project, serviceName: service})) || [];
  return list.filter((d) => d.destinationType === 'service' && d.serviceDestination?.serviceName === service);
}

async function attach(host, withWww = true) {
  const domains = await listDomains(frontendService);
  const ref = domains.find((d) => !d.host.endsWith('.easypanel.host')) || domains[0];
  if (!ref?.serviceDestination) throw new Error(`Serviço ${frontendService} sem domínio de referência — crie um host no painel primeiro.`);
  const wanted = withWww ? [host, `www.${host}`] : [host];
  const missing = wanted.filter((h) => !domains.some((d) => d.host === h));
  for (const h of missing) {
    const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 16)}`;
    const res = await epM('domains.createDomain', {
      id, destinationType: 'service', host: h,
      https: ref.https, certificateResolver: ref.certificateResolver ?? '',
      middlewares: ref.middlewares ?? [], path: ref.path ?? '/', wildcard: false,
      serviceDestination: ref.serviceDestination
    });
    console.log(res?.result ? `ok ${h}` : `falha ${h}: ${JSON.stringify(res).slice(0, 160)}`);
  }
  if (!missing.length) console.log('Domínios já anexados.');
}

async function detach(host) {
  const drop = new Set([host, `www.${host}`]);
  for (const d of await listDomains(frontendService)) {
    if (drop.has(d.host)) {
      await epM('domains.deleteDomain', {id: d.id});
      console.log(`removido ${d.host}`);
    }
  }
}

const [cmd, arg, ...flags] = process.argv.slice(2);
if (cmd === 'list') {
  for (const service of [frontendService, backendService]) {
    const domains = await listDomains(service);
    console.log(`\n${service}:`);
    for (const d of domains) console.log(`  ${d.host} → :${d.serviceDestination?.port ?? '?'} ${d.https ? 'https' : 'http'}`);
    if (!domains.length) console.log('  (sem domínios)');
  }
} else if (cmd === 'attach' && arg) {
  await attach(arg, !flags.includes('--no-www'));
} else if (cmd === 'detach' && arg) {
  await detach(arg);
} else if (cmd === 'envs') {
  console.log(`
BACKEND (${backendService}, interno, sem domínio público):
  PORT=4100
  APP_ORIGIN=https://<dominio-do-frontend>          (origem HTTPS exata para CORS)
  CORS_ORIGINS=https://<dominio-do-frontend>
  OPENROUTER_API_KEY / GROQ_API_KEY / ELEVENLABS_API_KEY (provedores)
  ELEVENLABS_VOICE_ID / ELEVENLABS_MODEL_ID
  CREDENTIALS_MASTER_KEY=<segredo longo>            (cofre BYOK; obrigatória em produção)
  CLIPQUICK_EXPORT_DIR=/app/exports                 (ou deixe vazio)
  CLIPQUICK_AUDIO_PYTHON=python3
  CLIPQUICK_RENDER_CONCURRENCY=2                    (subir conforme CPU do serviço)

FRONTEND (${frontendService}, único serviço público):
  PORT=3000
  BACKEND_INTERNAL_URL=http://<dns-interno-do-backend>:4100

Manutenção (só no terminal, nunca nos serviços):
  EASYPANEL_URL / EASYPANEL_API_TOKEN / EASYPANEL_PROJECT
  EASYPANEL_FRONTEND_SERVICE / EASYPANEL_BACKEND_SERVICE
`);
} else {
  console.log('Uso: node deploy/easypanel.mjs list|attach <host>|detach <host>|envs');
}
