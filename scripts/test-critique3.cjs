require('./src/env');
const {critiqueRenderedVideo} = require('./src/ai/creativePlan');
const fs = require('node:fs');
(async () => {
  const plan = JSON.parse(fs.readFileSync('jobs/job-d17bf9cc/creative-plan.json', 'utf8'));
  const result = await critiqueRenderedVideo('C:/tmp/full-test.mp4', plan);
  console.log(JSON.stringify(result, null, 1).slice(0, 2400));
})().catch((e) => { console.error('ERRO:', e.message); process.exit(1); });
