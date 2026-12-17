const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const dataDir = path.resolve(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'projects.json');

function now() {
  return new Date().toISOString();
}

function id(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

function load() {
  if (!fs.existsSync(dataFile)) return {projects: [], jobs: []};
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    return {projects: parsed.projects || [], jobs: parsed.jobs || []};
  } catch {
    return {projects: [], jobs: []};
  }
}

function save(state) {
  fs.mkdirSync(dataDir, {recursive: true});
  const tmp = `${dataFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, dataFile);
}

const state = load();

function persist() {
  save(state);
}

function publicProject(project) {
  return {
    ...project,
    artifactStatus: artifactStatusFor(project),
    revisions: (project.revisions || []).map((revision) => ({...revision})),
    messages: (project.messages || []).map((message) => ({...message})),
    assets: (project.assets || []).map((asset) => ({...asset}))
  };
}

function createProject(input = {}) {
  const createdAt = now();
  const title = input.title || 'Novo projeto';
  const durationSeconds = Math.max(15, Math.min(1200, Number(input.durationSeconds || 30)));
  const sceneSlice = durationSeconds / 5;
  const baseRevision = {
    id: id('rev'),
    label: 'A',
    createdAt,
    baseRevisionId: null,
    status: 'ativa',
    changes: {
      heroTreatment: 'flat',
      musicDipFinal: false,
      narrationText: input.narrationText || '',
      captionsEnabled: true,
      transitionStyle: 'mascaras-cinematograficas'
    },
    operations: [],
    note: 'Montagem inicial com guia cinematográfico aplicado.'
  };
  const project = {
    id: id('proj'),
    title,
    mode: input.mode || 'criar-do-zero',
    contentMode: input.contentMode || (input.mode === 'editar-meus-videos' ? 'edit-raw' : 'motion-from-idea'),
    durationPreset: input.durationPreset || 'motion_30',
    durationSeconds,
    aspectRatio: input.aspectRatio || '9:16',
    voiceMode: input.voiceMode === 'ai' ? 'ai' : 'own',
    elevenLabsBilling: input.elevenLabsBilling === 'byok' ? 'byok' : 'platform',
    soundtrack: input.soundtrack !== false,
    soundEffects: input.soundEffects !== false,
    quote: input.quote || null,
    workflow: input.workflow || null,
    createdAt,
    updatedAt: createdAt,
    briefing: input.briefing || 'Transformar a ideia em um vídeo claro, envolvente e pronto para revisão.',
    styleGuide: {
      nome: input.styleGuide?.nome || 'Direção adaptativa',
      temaReferencia: input.styleGuide?.temaReferencia || 'motion editorial e cinematográfico',
      atributosSelecionados: input.styleGuide?.atributosSelecionados || ['hierarquia tipográfica', 'movimento motivado pela fala', 'continuidade visual', 'motion blur controlado', 'trilha reduzida sob a voz'],
      identidadeCliente: input.styleGuide?.identidadeCliente || input.brandName || 'Identidade do projeto',
      paleta: input.styleGuide?.paleta || 'adaptada à marca',
      ritmo: input.styleGuide?.ritmo || 'cortes guiados por voz, ação e música',
      tipografia: input.styleGuide?.tipografia || 'Instrument Sans, alto contraste, títulos cinéticos'
    },
    storyboard: [
      {id: 'cena-1', intervalo: `0–${sceneSlice.toFixed(1)} s`, funcao: 'gancho', descricao: 'Abertura forte construída a partir da ideia e da primeira fala.'},
      {id: 'cena-2', intervalo: `${sceneSlice.toFixed(1)}–${(sceneSlice * 2).toFixed(1)} s`, funcao: 'contexto', descricao: 'Contextualização visual sem repetir literalmente a narração.'},
      {id: 'cena-3', intervalo: `${(sceneSlice * 2).toFixed(1)}–${(sceneSlice * 3).toFixed(1)} s`, funcao: 'progressão', descricao: 'Demonstração, prova ou desenvolvimento central.'},
      {id: 'cena-4', intervalo: `${(sceneSlice * 3).toFixed(1)}–${(sceneSlice * 4).toFixed(1)} s`, funcao: 'virada', descricao: 'Mudança de energia, escala ou enquadramento.'},
      {id: 'cena-5', intervalo: `${(sceneSlice * 4).toFixed(1)}–${durationSeconds.toFixed(1)} s`, funcao: 'ação', descricao: 'Conclusão e próxima ação com mixagem limpa.'}
    ],
    activeRevisionId: baseRevision.id,
    revisions: [baseRevision],
    messages: [],
    assets: [],
    previews: [],
    script: null,
    narration: null,
    references: [],
    contentVersion: 1,
    auditTrail: [{at: createdAt, what: 'projeto-criado', contentVersion: 1}],
    destination: 'exportacao-local-ou-pasta-do-projeto'
  };
  state.projects.push(project);
  persist();
  return publicProject(project);
}

function getProject(projectId) {
  const project = state.projects.find((item) => item.id === projectId);
  return project ? publicProject(project) : null;
}

function getMutableProject(projectId) {
  return state.projects.find((item) => item.id === projectId);
}

function listProjects() {
  return state.projects.map(publicProject);
}

function updateProject(projectId, patch = {}) {
  const project = getMutableProject(projectId);
  if (!project) return null;
  const allowed = ['workflow', 'script', 'narration', 'quote', 'storyboard', 'styleGuide', 'briefing', 'title', 'cuePlan', 'readingGuide', 'references'];
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(patch, key)) project[key] = patch[key];
  }
  project.updatedAt = now();
  persist();
  return publicProject(project);
}

// Versão monotônica do conteúdo que alimenta o render (roteiro, narração,
// briefing). Jobs pinam a versão em que foram criados — se a versão atual é
// maior, a prévia está desatualizada (artifactStatus, spec 06§8).
const CONTENT_FIELDS = new Set(['script', 'narration', 'briefing']);

function touchContent(projectId, what, details = {}) {
  const project = getMutableProject(projectId);
  if (!project) return null;
  project.contentVersion = Number(project.contentVersion || 1) + 1;
  const entry = {at: now(), what, contentVersion: project.contentVersion, ...details};
  project.auditTrail = [...(project.auditTrail || []), entry].slice(-80);
  persist();
  return entry;
}

// Status do artefato de prévia da revisão de conteúdo atual:
// ausente | gerando | pronto | desatualizado — derivado de jobs reais, nunca de timer.
function artifactStatusFor(project) {
  const jobs = state.jobs
    .filter((job) => job.projectId === project.id)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  if (!jobs.length) return {status: 'ausente'};
  const currentVersion = Number(project.contentVersion || 1);
  const active = jobs.find((job) => !['concluido', 'falhou', 'interrompido'].includes(job.status));
  if (active) return {status: 'gerando', jobId: active.id, contentVersion: active.contentVersion || null};
  const latestDone = jobs.find((job) => job.status === 'concluido');
  if (!latestDone) return {status: 'ausente'};
  const pinned = Number(latestDone.contentVersion || 0);
  if (pinned < currentVersion) {
    return {status: 'desatualizado', jobId: latestDone.id, contentVersion: pinned, currentVersion};
  }
  return {status: 'pronto', jobId: latestDone.id, contentVersion: pinned};
}

function activeRevision(project) {
  return project.revisions.find((revision) => revision.id === project.activeRevisionId) || project.revisions[0];
}

function addMessage(projectId, role, text, extra = {}) {
  const project = getMutableProject(projectId);
  if (!project) return null;
  const message = {id: id('msg'), role, text, createdAt: now(), ...extra};
  project.messages.push(message);
  project.updatedAt = now();
  persist();
  return message;
}

function addRevision(projectId, revisionInput) {
  const project = getMutableProject(projectId);
  if (!project) return null;
  const base = activeRevision(project);
  const label = String.fromCharCode(65 + project.revisions.length);
  const revision = {
    id: id('rev'),
    label,
    createdAt: now(),
    baseRevisionId: base.id,
    status: 'candidata',
    changes: {...base.changes, ...(revisionInput.changes || {})},
    operations: revisionInput.operations || [],
    note: revisionInput.note || ''
  };
  project.revisions.push(revision);
  project.updatedAt = now();
  persist();
  return revision;
}

function setActiveRevision(projectId, revisionId) {
  const project = getMutableProject(projectId);
  if (!project) return null;
  const revision = project.revisions.find((item) => item.id === revisionId);
  if (!revision) return null;
  project.activeRevisionId = revision.id;
  revision.status = 'ativa';
  project.updatedAt = now();
  persist();
  return publicProject(project);
}

function createJob(record) {
  const job = {id: id('job'), createdAt: now(), status: 'na-fila', progress: 0, artifacts: [], stageHistory: [], ...record};
  state.jobs.push(job);
  persist();
  return job;
}

// Todo job que não está em estado terminal quando o servidor sobe foi
// interrompido pelo processo anterior — marca como interrompido em vez de
// deixar em limbo eterno (a UI mostrava "renderizando" para sempre).
function recoverInterruptedJobs() {
  const terminal = new Set(['concluido', 'falhou', 'interrompido']);
  let recovered = 0;
  for (const job of state.jobs) {
    if (terminal.has(job.status)) continue;
    job.status = 'interrompido';
    job.error = 'Render interrompido por reinício do servidor. Peça uma nova prévia — o plano criativo é reaproveitado e não gera custo extra de IA.';
    job.progress = 100;
    job.updatedAt = now();
    recovered += 1;
  }
  if (recovered) persist();
  return recovered;
}

function activeJobForProject(projectId) {
  const terminal = new Set(['concluido', 'falhou', 'interrompido']);
  return state.jobs
    .filter((job) => job.projectId === projectId && !terminal.has(job.status))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0] || null;
}

function updateJob(jobId, patch) {
  const job = state.jobs.find((item) => item.id === jobId);
  if (!job) return null;
  Object.assign(job, patch, {updatedAt: now()});
  persist();
  return {...job};
}

function getJob(jobId) {
  const job = state.jobs.find((item) => item.id === jobId);
  return job ? {...job} : null;
}

function listJobs() {
  return state.jobs.map((job) => ({...job}));
}

function setVoiceoverPath(projectId, voiceoverPath, metadata = {}) {
  const project = getMutableProject(projectId);
  if (!project) return null;
  project.voiceoverPath = voiceoverPath;
  project.narration = {...(project.narration || {}), ...metadata, path: voiceoverPath, updatedAt: now()};
  project.updatedAt = now();
  persist();
  return publicProject(project);
}

function addAsset(projectId, asset) {
  const project = getMutableProject(projectId);
  if (!project) return null;
  project.assets = project.assets || [];
  const record = {id: id('asset'), createdAt: now(), ...asset};
  project.assets.push(record);
  project.updatedAt = now();
  persist();
  return record;
}

module.exports = {
  activeJobForProject,
  activeRevision,
  addAsset,
  addMessage,
  addRevision,
  artifactStatusFor,
  createJob,
  createProject,
  getJob,
  getProject,
  listJobs,
  listProjects,
  recoverInterruptedJobs,
  setActiveRevision,
  setVoiceoverPath,
  touchContent,
  updateJob,
  updateProject
};
