require('./src/env');
const {critiqueRenderedVideo} = require('./src/ai/creativePlan');
const fs = require('node:fs');
(async () => {
  const plan = JSON.parse(fs.readFileSync('jobs/job-d17bf9cc/creative-plan.json', 'utf8'));
  const result = await critiqueRenderedVideo('C:/tmp/full-test.mp4', plan);
  if (!result) { console.log('critica indisponivel (sem openrouter?)'); return; }
  console.log('NOTA:', result.nota, '| aprovado:', result.aprovado);
  console.log('VEREDITO:', (result.veredito || '').slice(0, 300));
  console.log('PROBLEMAS:', (result.problemas || []).slice(0, 3).map((p) => `[${p.severidade}] ${p.descricao || p.problema}`).join(' || ').slice(0, 500));
})().catch((e) => { console.error('ERRO:', e.message); process.exit(1); });
