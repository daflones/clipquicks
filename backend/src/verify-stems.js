const fs = require('node:fs');
const path = require('node:path');
const {renderComposition} = require('./render.cjs');
const {measureRms} = require('./renderQueue');

async function main() {
  const outDir = path.resolve(__dirname, '..', 'jobs', 'verificacao-stems');
  fs.mkdirSync(outDir, {recursive: true});
  const base = {
    title: 'Pulso — demonstração ClipQuick',
    narration: 'generated/pulso-narracao.wav',
    voiceEnabled: false,
    styleGuide: {palette: 'menta-amber'}
  };
  const results = {};
  for (const [name, changes] of Object.entries({
    A: {heroTreatment: 'flat', musicDipFinal: false},
    B: {heroTreatment: 'neon', musicDipFinal: true}
  })) {
    const propsFile = path.join(outDir, `props-${name}.json`);
    fs.writeFileSync(propsFile, JSON.stringify({...base, ...changes}, null, 2));
    const output = path.join(outDir, `stem-${name}.mp4`);
    if (!fs.existsSync(output)) {
      await renderComposition({compositionId: 'PulsoClipQuick', inputProps: JSON.parse(fs.readFileSync(propsFile, 'utf8')), outputLocation: output, jobId: `stem-${name}`});
    }
    results[name] = {file: output, rmsFinalDb: await measureRms(output, 12, 3)};
  }
  results.diferencaDb = results.A.rmsFinalDb - results.B.rmsFinalDb;
  fs.writeFileSync(path.join(outDir, 'resultado-stems.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
