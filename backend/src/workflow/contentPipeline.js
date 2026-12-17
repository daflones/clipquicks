const {chatJson, textProvider} = require('../ai/groq');

function wordsForDuration(seconds) {
  return Math.max(18, Math.round(seconds * 2.2));
}

function fallbackScript(project) {
  const seconds = Number(project.durationSeconds || 30);
  const idea = String(project.briefing || 'Transformar uma ideia em uma história visual clara.').trim();
  const subject = idea.replace(/^criar\s+/i, '').slice(0, 160);
  const sceneCount = seconds <= 60 ? 5 : seconds <= 360 ? 8 : 12;
  const slice = seconds / sceneCount;
  const scenes = Array.from({length: sceneCount}, (_, index) => ({
    id: `cena-${index + 1}`,
    start: Number((index * slice).toFixed(2)),
    end: Number(((index + 1) * slice).toFixed(2)),
    purpose: index === 0 ? 'gancho' : index === sceneCount - 1 ? 'ação' : index < sceneCount / 2 ? 'desenvolvimento' : 'prova e progressão',
    visualDirection: index === 0 ? 'Abrir com contraste visual e uma pergunta implícita.' : index === sceneCount - 1 ? 'End card limpo com próxima ação.' : 'Construir a ideia com mudança clara de composição, escala e ritmo.',
    motionDirection: index % 2 ? 'parallax, recorte e tipografia cinética' : 'revelação por máscara, push-in e match cut',
    audioDirection: index === 0 ? 'impacto curto e entrada da voz' : 'trilha com ducking sob a fala'
  }));
  return {
    title: project.title,
    hook: 'E se a sua ideia já nascesse pronta para prender atenção?',
    premise: subject,
    targetAudience: 'público definido no briefing',
    characters: [{id: 'narrador', name: 'Narrador', voiceDescription: 'PT-BR natural, confiante, sem tom publicitário exagerado'}],
    dialogue: [
      {sceneId: 'cena-1', speakerId: 'narrador', text: 'Toda boa história começa antes da primeira imagem: começa com uma ideia que merece ser vista.', delivery: 'próximo e curioso'},
      {sceneId: `cena-${Math.max(2, Math.ceil(sceneCount / 2))}`, speakerId: 'narrador', text: subject, delivery: 'claro, com pausas para os elementos visuais'},
      {sceneId: `cena-${sceneCount}`, speakerId: 'narrador', text: 'Agora transforme essa ideia em movimento.', delivery: 'conclusivo, sem pressa'}
    ],
    scenes,
    cta: `Venha conhecer ${project.title ? `o ${project.title}` : 'de perto'}.`,
    estimatedWords: wordsForDuration(seconds),
    provider: 'fallback-local',
    warnings: ['Roteiro-base criado sem provedor de IA; revise fatos, nomes e promessas antes de gerar a voz.']
  };
}

function normalizeScript(value, project, provider) {
  const fallback = fallbackScript(project);
  if (!value || typeof value !== 'object') return fallback;
  const seconds = Number(project.durationSeconds || 30);
  const characters = Array.isArray(value.characters) && value.characters.length
    ? value.characters.slice(0, 8).map((character, index) => ({
      id: String(character.id || `personagem-${index + 1}`).slice(0, 50),
      name: String(character.name || `Personagem ${index + 1}`).slice(0, 80),
      voiceDescription: String(character.voiceDescription || 'voz natural em português do Brasil').slice(0, 220),
      voiceId: character.voiceId ? String(character.voiceId).slice(0, 100) : null
    }))
    : fallback.characters;
  const characterIds = new Set(characters.map((item) => item.id));
  const scenes = Array.isArray(value.scenes) && value.scenes.length
    ? value.scenes.slice(0, seconds > 360 ? 30 : 16).map((scene, index) => ({
      id: String(scene.id || `cena-${index + 1}`).slice(0, 50),
      start: Math.max(0, Number(scene.start || 0)),
      end: Math.min(seconds, Math.max(Number(scene.end || 0), Number(scene.start || 0) + 0.25)),
      purpose: String(scene.purpose || 'desenvolvimento').slice(0, 100),
      visualDirection: String(scene.visualDirection || '').slice(0, 500),
      motionDirection: String(scene.motionDirection || '').slice(0, 350),
      audioDirection: String(scene.audioDirection || '').slice(0, 350)
    }))
    : fallback.scenes;
  const sceneIds = new Set(scenes.map((item) => item.id));
  const dialogue = Array.isArray(value.dialogue)
    ? value.dialogue.slice(0, 120).map((line) => ({
      sceneId: sceneIds.has(line.sceneId) ? line.sceneId : scenes[0].id,
      speakerId: characterIds.has(line.speakerId) ? line.speakerId : characters[0].id,
      text: String(line.text || '').trim().slice(0, 1400),
      delivery: String(line.delivery || 'natural').slice(0, 180)
    })).filter((line) => line.text)
    : fallback.dialogue;
  return {
    title: String(value.title || fallback.title).slice(0, 140),
    hook: String(value.hook || fallback.hook).slice(0, 280),
    premise: String(value.premise || fallback.premise).slice(0, 700),
    targetAudience: String(value.targetAudience || fallback.targetAudience).slice(0, 300),
    characters,
    dialogue: dialogue.length ? dialogue : fallback.dialogue,
    scenes,
    cta: String(value.cta || fallback.cta).slice(0, 220),
    estimatedWords: dialogue.reduce((sum, line) => sum + line.text.split(/\s+/).filter(Boolean).length, 0),
    provider,
    warnings: Array.isArray(value.warnings) ? value.warnings.map(String).slice(0, 8) : []
  };
}

async function generateScript(project) {
  if (!textProvider()) return fallbackScript(project);
  const seconds = Number(project.durationSeconds || 30);
  const system = `Você é roteirista e diretor sênior de vídeos em motion, escrevendo para SER FALADO em voz alta. Responda somente JSON válido.

Regras inegociáveis do roteiro falado:
- JAMAIS copie o briefing ou partes dele como fala — o briefing é instrução para você, não texto narrado;
- escreva como gente fala: frases curtas, concretas, com ritmo; nada de linguagem de marketing genérica;
- a primeira fala é um gancho que cria tensão ou curiosidade real sobre o tema — nunca comece explicando o que o vídeo é;
- cada fala carrega UMA ideia; se uma frase precisa de vírgula dupla, quebre em duas falas;
- as falas devem fazer sentido ouvidas sozinhas, sem o vídeo — o vídeo amplifica, não traduz;
- o CTA final é direto e específico ao negócio do briefing (nunca genérico);
- dialogue.text contém APENAS o que será dito em voz alta — sem indicações de cena, sem colchetes;
- escreva no máximo ${wordsForDuration(seconds)} palavras de voz somando todas as falas;
- cenas nascem das falas: direção visual e de motion concretas (elementos, câmera, transição), nunca decorativas;
- não invente dados factuais, números ou depoimentos que não estejam no briefing.`;
  const user = JSON.stringify({
    briefing: project.briefing,
    title: project.title,
    contentMode: project.contentMode,
    durationSeconds: seconds,
    aspectRatio: project.aspectRatio,
    voiceMode: project.voiceMode,
    format: {
      title: '', hook: '', premise: '', targetAudience: '', cta: '', warnings: [],
      characters: [{id: 'narrador', name: 'Narrador', voiceDescription: ''}],
      dialogue: [{sceneId: 'cena-1', speakerId: 'narrador', text: '', delivery: ''}],
      scenes: [{id: 'cena-1', start: 0, end: 3, purpose: 'gancho', visualDirection: '', motionDirection: '', audioDirection: ''}]
    }
  });
  const result = await chatJson({system, user, model: process.env.OPENROUTER_SCRIPT_MODEL || process.env.OPENROUTER_PLANNER_MODEL || undefined, maxTokens: seconds > 360 ? 7000 : 4200, temperature: 0.4});
  return normalizeScript(result.data, project, `${result.provider}:${result.model}`);
}

module.exports = {fallbackScript, generateScript, normalizeScript};
