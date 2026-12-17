const STAGES = Object.freeze([
  ['briefing', 'Ideia e objetivo'],
  ['script', 'Roteiro, gancho e falas'],
  ['voice-cast', 'Personagens e vozes'],
  ['narration', 'Narração'],
  ['timing', 'Transcrição e marcação de tempo'],
  ['edit-plan', 'Direção cena a cena'],
  ['assets', 'Visuais, trilha e efeitos'],
  ['render', 'Montagem e render'],
  ['quality', 'Revisão de qualidade'],
  ['ready', 'Entrega']
]);

function createWorkflow(input = {}) {
  const ownVoice = input.voiceMode !== 'ai';
  return {
    version: 1,
    currentStage: 'script',
    voiceMode: ownVoice ? 'own' : 'ai',
    stages: STAGES.map(([id, label], index) => ({
      id,
      label,
      status: index === 0 ? 'complete' : id === 'script' ? 'in-progress' : id === 'narration' && ownVoice ? 'waiting' : 'pending',
      message: id === 'narration' && ownVoice ? 'O vídeo só avança para sincronização depois que o áudio real for enviado.' : ''
    })),
    events: [{at: new Date().toISOString(), type: 'workflow-created', stage: 'script'}]
  };
}

function advanceWorkflow(workflow, stageId, patch = {}) {
  if (!STAGES.some(([id]) => id === stageId)) throw new Error(`Etapa inválida: ${stageId}`);
  const next = JSON.parse(JSON.stringify(workflow));
  const targetIndex = next.stages.findIndex((stage) => stage.id === stageId);
  next.stages = next.stages.map((stage, index) => {
    if (index < targetIndex && stage.status !== 'failed') return {...stage, status: 'complete'};
    if (index === targetIndex) return {...stage, status: patch.status || 'in-progress', message: patch.message || stage.message || ''};
    return stage;
  });
  next.currentStage = stageId;
  next.events.push({at: new Date().toISOString(), type: patch.eventType || 'stage-updated', stage: stageId, detail: patch.detail || ''});
  return next;
}

module.exports = {STAGES, createWorkflow, advanceWorkflow};
