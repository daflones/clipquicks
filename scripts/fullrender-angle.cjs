process.env.CLIPQUICK_RENDER_CONCURRENCY = '6';
process.env.CLIPQUICK_GL = 'angle';
require('./src/env');
process.env.CLIPQUICK_GL = 'angle';
const {renderComposition} = require('./src/render.cjs');
const fs = require('node:fs');
const t0 = Date.now();
const props = JSON.parse(fs.readFileSync('jobs/job-d17bf9cc/props.json', 'utf8'));
renderComposition({
  compositionId: 'AnuncioCinematico',
  inputProps: props,
  outputLocation: 'C:/tmp/full-angle.mp4',
  jobId: 'benchangle',
  frameRange: [0, 149]
}).then((r) => {
  console.log('ANGLE_150FRAMES_MS', Date.now() - t0);
}).catch((e) => {
  console.error('ANGLE_FAILED', e && e.message ? e.message.slice(0, 500) : e);
  process.exit(1);
});
