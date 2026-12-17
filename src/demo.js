const fs = require('node:fs');
const path = require('node:path');
const {
  addMessage,
  addRevision,
  createProject,
  getJob,
  getProject,
  listJobs,
  listProjects
} = require('./store');
const {interpretarMensagem} = require('./interpret');
const {interpretarConversa} = require('./ai/groq');
const {startPreviewRender, exportRoot, measureRms} = require('./renderQueue');

const TITLE = 'Pulso — anúncio IA ClipQuick';
const msg1 = 'Me mostra os primeiros 15 segundos.';
const msg2 = 'Entre 6 e 9 segundos, deixa o produto mais neon e cinematográfico. E baixa a trilha só nos três segundos finais para a voz fechar limpa. Deixa o resto igual.';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitJob(jobId) {
  for (;;) {
    const job = getJob(jobId);
    if (!job) throw new Error(`Job ${jobId} não encontrado`);
    if (job.status === 'concluido') return job;
    if (job.status === 'falhou') throw new Error(job.error || `Job ${jobId} falhou`);
    await sleep(1500);
  }
}

function completedJobFor(revisionId) {
  return listJobs().find((job) => job.revisionId === revisionId && job.status === 'concluido' && job.artifacts?.length);
}

async function ensureRender(projectId, revision) {
  const existing = completedJobFor(revision.id);
  if (existing) return existing;
  const job = startPreviewRender(getProject(projectId), revision);
  return waitJob(job.id);
}

async function main() {
  let project = listProjects().find((item) => item.title === TITLE);
  if (!project) {
    project = createProject({
      title: TITLE,
      briefing: 'Criar um anúncio vertical profissional de 15 segundos para a sessão musical Pulso, com voz em português, produto real como protagonista, transições cinematográficas e CTA premium.',
      narrationText: 'Pulso não é só música. É cor, impacto e movimento. Uma sessão eletrônica criada para atravessar a tela. Ouça agora.'
    });
    addMessage(project.id, 'user', msg1);
    addMessage(project.id, 'editor', 'Analisei o key visual, a trilha e a narração. Montei cinco cenas com produto real, macro, ondas medidas da música, tipografia editorial e end card premium. Renderizando a prévia A de 15 segundos.', {kind: 'preview'});
  }

  const revisionA = getProject(project.id).revisions[0];
  const doneA = await ensureRender(project.id, revisionA);

  let revisionB = getProject(project.id).revisions.find((revision) => revision.changes.heroTreatment === 'neon' && revision.changes.musicDipFinal);
  let replyB = 'Na revisão B o produto ganha brilho neon, contraste e profundidade no trecho central. A partir de 12 s a trilha desce 9 dB para a voz fechar limpa. Compare as duas versões no mesmo instante.';
  if (!revisionB) {
    addMessage(project.id, 'user', msg2);
    let interpretation;
    try {
      interpretation = await interpretarConversa(getProject(project.id), msg2);
    } catch {
      interpretation = interpretarMensagem(getProject(project.id), msg2);
    }
    if (!interpretation.proposal) throw new Error('A mensagem de revisão não gerou proposta estruturada.');
    replyB = interpretation.reply;
    revisionB = addRevision(project.id, {
      changes: interpretation.proposal.changes,
      operations: interpretation.proposal.operations,
      note: interpretation.reply
    });
    addMessage(project.id, 'editor', interpretation.reply, {kind: 'edit-proposal', revisionId: revisionB.id});
  }
  const doneB = await ensureRender(project.id, revisionB);

  const outDir = exportRoot();
  const fileA = doneA.artifacts?.[0]?.path;
  const fileB = doneB.artifacts?.[0]?.path;
  const comparison = {
    projectId: project.id,
    revisaoA: revisionA.id,
    revisaoB: revisionB.id,
    jobs: [doneA, doneB],
    arquivos: {A: fileA, B: fileB},
    medidas: {
      rmsFinalA: fileA ? await measureRms(fileA, 12, 3).catch(() => null) : null,
      rmsFinalB: fileB ? await measureRms(fileB, 12, 3).catch(() => null) : null
    },
    esperado: {
      frames: 450,
      fps: 30,
      visualAlterado: '[6,9) produto flat → neon cinematográfico',
      audioAlterado: '[12,15) trilha -9 dB',
      preservado: 'demais cenas, textos e ritmo'
    }
  };
  fs.mkdirSync(outDir, {recursive: true});
  fs.writeFileSync(path.join(outDir, 'clipquick-verificacao-previas.json'), JSON.stringify(comparison, null, 2));
  fs.writeFileSync(path.join(outDir, 'clipquick-dialogo-previas.md'), `# Diálogo da demonstração ClipQuick\n\n**Eduardo** — ${msg1}\n\n**Editor** — Montei a abertura “Som em cor”, a batida gráfica, a onda medida da trilha e o convite para ouvir o set. Renderizei a prévia A de 15 segundos.\n\n**Eduardo** — ${msg2}\n\n**Editor** — ${replyB}\n\n## Resultado\n\n- Revisão A: \`${path.basename(fileA || '')}\`\n- Revisão B: \`${path.basename(fileB || '')}\`\n- Alteração visual: produto com tratamento neon cinematográfico no bloco de 6–9 s.\n- Alteração de mix: trilha reduzida 9 dB nos 3 s finais.\n- Narração: ${doneA.narrationProvider || doneB.narrationProvider || 'mesma fonte de voz do job'}\n`);
  console.log(JSON.stringify({ok: true, fileA, fileB, projectId: project.id}, null, 2));
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
