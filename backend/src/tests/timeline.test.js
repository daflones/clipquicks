const assert = require('node:assert/strict');
const {interpretarMensagem, extrairIntervalo} = require('../interpret');
const {validateMp4} = require('../renderQueue');
const {normalizePlan} = require('../ai/creativePlan');
const {extractJson} = require('../ai/json');

const project = {
  activeRevisionId: 'rev-a',
  revisions: [{id: 'rev-a', changes: {heroTreatment: 'flat', musicDipFinal: false}}]
};

assert.deepEqual(extrairIntervalo('Entre 6 e 9 segundos, muda o disco'), [6, 9]);
assert.equal(interpretarMensagem(project, 'Me mostra os primeiros 15 segundos.').kind, 'preview');
const edit = interpretarMensagem(project, 'Entre 6 e 9 segundos, muda o disco da campanha Pulso de flat para neon 3D. E baixa a trilha só nos três segundos finais. Deixa o resto igual.');
assert.equal(edit.kind, 'edit-proposal');
assert.equal(edit.proposal.changes.heroTreatment, 'neon');
assert.equal(edit.proposal.changes.musicDipFinal, true);
assert.equal(edit.proposal.operations.length, 2);
assert.equal(interpretarMensagem(project, 'muda isso aí').kind, 'clarification');
assert.equal(interpretarMensagem(project, 'volta a primeira versão').kind, 'activate-revision');

const valid = validateMp4({
  format: {duration: '15.019'},
  streams: [
    {codec_type: 'video', codec_name: 'h264', width: 540, height: 960},
    {codec_type: 'audio', codec_name: 'aac'}
  ]
}, {duration: 15, width: 540, height: 960});
assert.equal(valid.ok, true);

const plan = normalizePlan({
  paleta: {primaria: 'cor invalida'},
  cenas: [
    {layout: 'hero-product', headline: 'Textura que se escuta', caption: 'Uma peça curta, ritmada e pronta para vertical.', transition: 'linearBlur'},
    {layout: 'macro-detail', headline: 'Cada batida vira luz.', transition: 'crossZoom'},
    {layout: 'sonic-waves', headline: 'Profundidade que se escuta.', transition: 'dreamyZoom'},
    {layout: 'kinetic-type', headline: 'Aumente o volume.', transition: 'blurSlide'},
    {layout: 'kinetic-type', headline: 'Final sem layout correto.', transition: 'pushCut'}
  ]
}, {title: 'Pulso'}, {});
assert.equal(plan.cenas.length, 5);
// headline forte do diretor passa intacta — nunca reescrita por conteúdo hardcoded
assert.equal(plan.cenas[0].headline, 'Textura que se escuta');
assert.equal(plan.cenas[0].transition, 'linearBlur');
// caption meta-referencial ("peça curta... vertical") é descartada
assert.equal(/peça curta/i.test(plan.cenas[0].caption), false);
assert.ok(Array.isArray(plan.execucao));
assert.equal(plan.cenas[4].layout, 'end-card');
assert.equal(plan.paleta.primaria, '#76E4BD');
assert.deepEqual(extractJson('```json\n{"ok":true}\n```'), {ok: true});

console.log('Testes de interpretação, plano criativo e validação passaram.');
