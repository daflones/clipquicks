process.env.CLIPQUICK_RENDER_CONCURRENCY = process.env.CLIPQUICK_RENDER_CONCURRENCY || '6';
require('./src/env');
const {renderComposition} = require('./src/render.cjs');
const fs = require('node:fs');
const t0 = Date.now();
const props = JSON.parse(fs.readFileSync('jobs/job-d17bf9cc/props.json', 'utf8'));
renderComposition({
  compositionId: 'AnuncioCinematico',
  inputProps: props,
  outputLocation: 'C:/tmp/full-test.mp4',
  jobId: 'bench'
}).then((r) => {
  console.log('FULL_RENDER_MS', Date.now() - t0, JSON.stringify({w: r.width, h: r.height, frames: r.durationInFrames}));
}).catch((e) => {
  console.error('FAILED_AFTER_MS', Date.now() - t0);
  console.error(e && e.stack ? e.stack.slice(0, 2000) : e);
  process.exit(1);
});
