const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
require('../env');
const {openRouterConfigured, openRouterChatJson, imagePart, videoPart, audioPart} = require('./openrouter');
const {asArray, text, number} = require('./json');
const {relevantTechniques, audioDirection, coreDirection, readKnowledge} = require('../knowledge');
const {projectReferences} = require('../references');
const {frameStrip, videoStrips} = require('./frameStrips');

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {windowsHide: true});
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({stdout, stderr});
      else reject(new Error(stderr || stdout || `${command} saiu com código ${code}`));
    });
  });
}

async function probeMedia(file) {
  const {stdout} = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  return JSON.parse(stdout);
}

function isVideo(file) {
  return /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(file || '');
}

function isImage(file) {
  return /\.(png|jpe?g|webp)$/i.test(file || '');
}

function publicAssetPath(asset) {
  if (!asset) return null;
  if (asset.publicPath) return path.resolve(__dirname, '..', '..', 'public', asset.publicPath);
  if (asset.path) return path.resolve(asset.path);
  return null;
}

async function createAnalysisProxy(videoPath, workDir) {
  fs.mkdirSync(workDir, {recursive: true});
  const out = path.join(workDir, 'analise-proxy.mp4');
  if (fs.existsSync(out) && fs.statSync(out).size > 10000) return out;
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-i', videoPath,
    '-t', '20',
    '-vf', 'scale=640:-2,fps=12',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '64k',
    '-movflags', '+faststart',
    out
  ]);
  if (!fs.existsSync(out) || fs.statSync(out).size < 10000) throw new Error('Não consegui criar proxy de análise.');
  return out;
}

// Modelo do diretor: GPT-4.1 mini não recebe video/áudio nativo — em vez disso
// extrai uma grade de quadros (tile 3x3) por vídeo. Mais barato e espacialmente fiel.
function plannerModel() {
  return process.env.OPENROUTER_PLANNER_MODEL || 'openai/gpt-4.1-mini';
}

function critiqueModel() {
  return process.env.OPENROUTER_CRITIQUE_MODEL || plannerModel();
}

function defaultCreativePlan(project, reason = 'fallback-local') {
  const title = project?.title || 'o projeto';
  const briefing = String(project?.briefing || '').trim();
  const tema = briefing ? briefing.replace(/^criar\s+/i, '').slice(0, 90) : title;
  const dialogue = (project?.script?.dialogue || []).map((line) => line.text).filter(Boolean);
  const narration = dialogue.join(' ').slice(0, 300);
  const duration = Number(project?.durationSeconds || 15);
  const cta = String(project?.script?.cta || '').trim();

  // Estrutura derivada do roteiro real: uma cena por fala (até 5) + cena de ação
  // quando há CTA. Headlines vazias — a composição as supre com as falas canônicas.
  const papeis = ['gancho', 'desejo', 'demonstração', 'energia', 'energia'];
  const transitions = ['linearBlur', 'crossZoom', 'dreamyZoom', 'blurSlide', 'filmBurn'];
  const lineScenes = dialogue.slice(0, 5).map((lineText, index) => ({
    id: `fala-${index + 1}`,
    papel: papeis[index] || 'energia',
    inicio: Math.round((duration / Math.max(dialogue.length, 1)) * index * 10) / 10,
    fim: Math.round((duration / Math.max(dialogue.length, 1)) * (index + 1) * 10) / 10,
    layout: index === 0 ? 'kinetic-type' : ['hero-product', 'macro-detail', 'sonic-waves', 'kinetic-type'][index % 4],
    headline: '', subheadline: '', caption: '',
    visualFocus: `cena a serviço da fala: "${String(lineText).slice(0, 80)}"`,
    camera: 'movimento contínuo motivado pela fala',
    transition: transitions[index % transitions.length]
  }));
  if (!lineScenes.length) {
    lineScenes.push({id: 'abertura', papel: 'gancho', inicio: 0, fim: duration, layout: 'kinetic-type', headline: '', subheadline: '', caption: '', visualFocus: `tema: ${tema}`, camera: 'push-in lento', transition: 'linearBlur'});
  }
  if (cta) {
    lineScenes.push({id: 'cta', papel: 'ação', inicio: Math.max(0, duration - 3), fim: duration, layout: 'end-card', headline: '', subheadline: '', caption: '', visualFocus: 'end card limpo com a próxima ação', camera: 'estático com respiração luminosa', transition: 'pushCut'});
  }

  return {
    provider: reason,
    objetivo: `Realizar "${tema}" em um vídeo vertical de ${duration} segundos, com coesão entre fala, imagem e ritmo.`,
    publico: 'público de redes sociais verticais que decide nos primeiros dois segundos',
    tom: 'cinematográfico, preciso e coerente com o briefing',
    narracao: narration,
    paleta: {fundo: '#090b12', texto: '#f4f0e7', primaria: '#76E4BD', secundaria: '#f05ea8', destaque: '#48e6ff'},
    cenas: lineScenes,
    elementos: ['elemento visual central do briefing', 'tipografia editorial', 'luz volumétrica', 'grão fino', 'transições com motion blur'],
    qualidade: ['sem marcas de revisão visíveis', 'CTA limpo', 'área segura vertical', 'narração sincronizada']
  };
}

const allowedLayouts = new Set(['hero-product', 'macro-detail', 'sonic-waves', 'kinetic-type', 'end-card']);
const allowedTransitions = new Set(['linearBlur', 'crossZoom', 'dreamyZoom', 'blurSlide', 'filmBurn', 'pushCut']);

function color(value, fallback) {
  const candidate = String(value || '').trim();
  return /^#[0-9a-f]{6}$/i.test(candidate) ? candidate : fallback;
}

function normalizePlan(candidate, project, meta = {}) {
  const fallback = defaultCreativePlan(project, meta.provider || 'fallback-local');
  const source = candidate && typeof candidate === 'object' ? candidate : {};
  const duration = Number(project?.durationSeconds || 15);
  // Cenas dinâmicas: 3 a 7, derivadas do roteiro — nunca um número fixo.
  const scenes = asArray(source.cenas).slice(0, 7).map((scene, index) => {
    const base = fallback.cenas[Math.min(index, fallback.cenas.length - 1)];
    return {
      id: text(scene?.id, `cena-${index + 1}`, 40),
      papel: text(scene?.papel, base.papel, 60),
      inicio: number(scene?.inicio, 0, 0, duration),
      fim: number(scene?.fim, duration, 0, duration + 1),
      layout: allowedLayouts.has(scene?.layout) ? scene.layout : 'kinetic-type',
      headline: text(scene?.headline, base.headline, 74),
      subheadline: text(scene?.subheadline, base.subheadline, 58),
      caption: text(scene?.caption, base.caption, 130),
      visualFocus: text(scene?.visualFocus, base.visualFocus, 160),
      camera: text(scene?.camera, base.camera, 130),
      transition: allowedTransitions.has(scene?.transition) ? scene.transition : base.transition,
      oQueFazer: text(scene?.o_que_fazer ?? scene?.oQueFazer, '', 260),
      comoFazer: text(scene?.como_fazer ?? scene?.comoFazer, '', 320),
      elementos: asArray(scene?.elementos).map((item) => text(item, '', 80)).filter(Boolean).slice(0, 6),
      deixa: text(scene?.deixa, '', 60)
    };
  });
  while (scenes.length < 3) {
    const base = fallback.cenas[Math.min(scenes.length, fallback.cenas.length - 1)];
    scenes.push({...base, id: `cena-${scenes.length + 1}`});
  }
  const cleanedScenes = scenes.map((scene, index) => {
    const isLast = index === scenes.length - 1;
    const metaCaption = /peça curta|pronta para vertical|visual responde|processo de render|esta edição/i.test(scene.caption || '');
    return {
      ...scene,
      layout: isLast && scene.papel === 'ação' ? 'end-card' : scene.layout,
      caption: metaCaption ? '' : scene.caption
    };
  });
  return {
    ...fallback,
    objetivo: text(source.objetivo, fallback.objetivo, 240),
    publico: text(source.publico, fallback.publico, 180),
    tom: text(source.tom, fallback.tom, 160),
    narracao: text(source.narracao, fallback.narracao, 900),
    paleta: {
      fundo: color(source.paleta?.fundo, fallback.paleta.fundo),
      texto: color(source.paleta?.texto, fallback.paleta.texto),
      primaria: color(source.paleta?.primaria, fallback.paleta.primaria),
      secundaria: color(source.paleta?.secundaria, fallback.paleta.secundaria),
      destaque: color(source.paleta?.destaque, fallback.paleta.destaque)
    },
    cenas: cleanedScenes,
    elementos: asArray(source.elementos).map((item) => text(item, '', 100)).filter(Boolean).slice(0, 10).concat(fallback.elementos).slice(0, 10),
    qualidade: asArray(source.qualidade).map((item) => text(item, '', 120)).filter(Boolean).slice(0, 10),
    execucao: asArray(source.execucao).map((item) => text(item, '', 200)).filter(Boolean).slice(0, 12),
    trilha: source.trilha && typeof source.trilha === 'object' ? {
      clima: text(source.trilha.clima, '', 160),
      entrada: text(source.trilha.entrada, '', 160),
      final: text(source.trilha.final, '', 160)
    } : null,
    analise: source.analise && typeof source.analise === 'object' ? source.analise : {},
    provider: meta.provider || source.provider || fallback.provider,
    model: meta.model,
    custo: meta.cost,
    erro: meta.error
  };
}

function plannerPrompt({project, revision, transcript, assetMetadata, hasProductImage}) {
  const falas = (project.script?.dialogue || []).map((line) => line.text).filter(Boolean);
  return `Você é um diretor criativo sênior de anúncios verticais, motion design e edição cinematográfica.
Analise a grade de quadros do material anexado (cada grade cobre o filme em ordem cronológica, da esquerda para a direita, de cima para baixo), o briefing e a narração. Crie um plano executável para um vídeo vertical de ${project.durationSeconds || 15} segundos em PT-BR.

Você é o DIRETOR deste filme — não um assistente que resume. O plano precisa deixar claro, cena a cena: O QUE fazer, COMO fazer e QUAIS elementos usar. Sua cultura de direção (estúdio interno) está no fim deste prompt — honre-a.

O resultado anterior foi reprovado por parecer infantil: barras pixeladas, disco vetorial artificial, textos explicativos demais e ausência de material fotográfico premium. Não repita isso.

${hasProductImage
    ? 'O usuário ENVIOU imagem do produto/assunto — ela é a protagonista. Direcione cenas hero-product, macro-detail e sonic-waves com ela.'
    : `ATENÇÃO — NÃO EXISTE nenhuma imagem do produto/assunto enviada pelo usuário. O vídeo será construído com TIPOGRAFIA CINÉTICA + fundos procedurais animados em código (aurora, ondas de áudio, grão, luz). NUNCA finja que existe fotografia de produto: não mencione "macro do produto", "reflexo na superfície", "material fotográfico" nem layouts que dependam de foto. Prefira layout kinetic-type em todas as cenas, com palavras poderosas em vez de imagens — é assim que grandes canais tipográficos (estilo editorial/cult) fazem. A força do filme virá de: manchetes sensoriais, revelação por máscara, ritmo de cortes, paleta e movimento de câmera virtual sobre a própria tipografia.`}

Regras criativas:
- o roteiro governa a direção: cada cena nasce de uma fala, deixa ou pausa — nunca decorativa;
${hasProductImage ? '- use o material real do usuário como protagonista, com movimento de câmera, profundidade, reflexos, luz volumétrica e composição editorial;' : '- protagonista = tipografia e movimento; trate as palavras como elementos físicos (peso, impacto, respiração);'}
- texto curto, sofisticado e legível; nada de legendas explicando o processo, o formato, o render ou a edição;
- headline nunca pode ser apenas o nome da marca ou uma palavra genérica; escreva frases sensoriais de 3 a 7 palavras;
- cenas com função clara: gancho, desejo, demonstração, energia, ação;
- transições cinematográficas motivadas por movimento/luz, nunca aleatórias;
- ritmo orientado pela música e pelas pausas da narração;
- não incluir marcas como "VERSÃO A" ou "REVISÃO B" no vídeo final;
- manter CTA limpo e premium.

Quantidade de cenas: derive do roteiro — normalmente uma cena por bloco de fala (mínimo 3, máximo 7). O roteiro deste projeto tem ${falas.length} falas. Os campos inicio/fim devem seguir o tempo real da narração (use os segmentos/tempos por palavra quando disponíveis) e cobrir de 0 a ${project.durationSeconds || 15} segundos sem buracos.

Responda SOMENTE JSON válido neste formato:
{
  "analise": {"conteudo":"o que você viu nas grades de quadros", "materiais":"o que existe de utilizável", "problemasEvitados":[], "oportunidades":[]},
  "objetivo":"uma frase de direção — o efeito que o filme deve causar",
  "publico":"",
  "tom":"",
  "narracao":"roteiro final de voz em PT-BR, no máximo 70 palavras",
  "paleta":{"fundo":"#090b12","texto":"#f4f0e7","primaria":"#76E4BD","secundaria":"#f05ea8","destaque":"#48e6ff"},
  "execucao":["passo concreto de montagem em ordem — ex.: 'abrir no detalhe macro antes de revelar o todo'"],
  "trilha":{"clima":"tipo de cama sonora", "entrada":"como a música entra", "final":"como fecha sob o CTA"},
  "cenas":[
    {"id":"abertura","papel":"gancho","inicio":0,"fim":3,"layout":"kinetic-type","headline":"","subheadline":"","caption":"","visualFocus":"","camera":"","transition":"linearBlur","o_que_fazer":"a ação concreta na tela","como_fazer":"técnica e parâmetros — máscara, easing, quadros, paralaxe","elementos":["elemento visual concreto"],"deixa":"palavra da narração que dispara a cena"},
    {"id":"...","papel":"desejo/demonstração/energia","inicio":0,"fim":0,"layout":"","headline":"","subheadline":"","caption":"","visualFocus":"","camera":"","transition":"","o_que_fazer":"","como_fazer":"","elementos":[],"deixa":""},
    {"id":"cta","papel":"ação","inicio":0,"fim":0,"layout":"end-card","headline":"","subheadline":"","caption":"","visualFocus":"","camera":"","transition":"pushCut","o_que_fazer":"","como_fazer":"","elementos":[],"deixa":""}
  ],
  "elementos":["inventário completo de elementos visuais do filme"],
  "qualidade":[]
}

Layouts permitidos: hero-product, macro-detail, sonic-waves, kinetic-type, end-card${hasProductImage ? '' : ' (sem imagem enviada, TODOS caem para tratamento tipográfico — escreva as cenas pensando em tipografia)'}.
Transições permitidas: linearBlur, crossZoom, dreamyZoom, blurSlide, filmBurn, pushCut.

Contexto estruturado:
${JSON.stringify({
  titulo: project.title,
  briefing: project.briefing,
  guiaDeEstilo: project.styleGuide,
  direcaoCriativaDaRevisao: revision?.changes?.creativeDirection || '',
  operacoesDaRevisao: revision?.operations || [],
  transcricaoNarracao: transcript?.text || revision?.changes?.narrationText || '',
  segmentosNarracao: transcript?.segments || [],
  temposPorPalavra: transcript?.palavrasResumo || null,
  metadados: assetMetadata,
  repertorioDoEstudio: relevantTechniques(`${project.briefing} ${project.title} ${transcript?.text || ''}`, {limit: 3}).map((item) => item.sheet),
  referenciasDeEstilo: projectReferences(project).filter((item) => item.analysis).map((item) => ({
    nome: item.name,
    resumo: item.analysis.resumo,
    ritmo: item.analysis.ritmo,
    paleta: item.analysis.paleta,
    movimento: item.analysis.movimento,
    tipografia: item.analysis.tipografia,
    regras_adotar: item.analysis.regras_adotar,
    regras_evitar: item.analysis.regras_evitar
  })),
  regraDeAudio: (audioDirection() || '').slice(0, 1600)
}, null, 2)}

Cultura de direção do estúdio (prompt mestre — extraia princípios, não copie literalmente):
${(coreDirection(4200) || '').trim()}

Como o roteiro vira tela:
${(readKnowledge('direcao/00_ROTEIRO_PARA_TELA.md', 2600) || '').trim()}

Vocabulário de motion medido:
${(readKnowledge('direcao/04_MOTION.md', 2600) || '').trim()}`;
}

async function buildCreativePlan({project, revision, transcript, workDir}) {
  fs.mkdirSync(workDir, {recursive: true});
  const assets = project.assets || [];
  const bruto = assets.find((asset) => asset.role === 'bruto');
  const references = assets.filter((asset) => asset.role !== 'bruto').slice(0, 3);
  const parts = [];
  const assetMetadata = {bruto: null, referencias: []};
  let proxy = null;

  try {
    const brutoPath = publicAssetPath(bruto);
    if (brutoPath && fs.existsSync(brutoPath) && isVideo(brutoPath)) {
      proxy = await createAnalysisProxy(brutoPath, workDir);
      const {strips, duration} = await videoStrips(proxy, workDir, 'bruto');
      assetMetadata.bruto = {
        nome: bruto.name || path.basename(brutoPath),
        proxy: path.basename(proxy),
        duracao: duration,
        quadrosAnalisados: strips.length * 9
      };
      for (const strip of strips) parts.push(imagePart(strip));
    }

    for (const reference of references) {
      const referencePath = publicAssetPath(reference);
      if (referencePath && fs.existsSync(referencePath) && isImage(referencePath) && fs.statSync(referencePath).size < 4_000_000) {
        parts.push(imagePart(referencePath));
        assetMetadata.referencias.push({nome: reference.name || path.basename(referencePath), tipo: 'imagem'});
      } else if (referencePath && fs.existsSync(referencePath) && isVideo(referencePath)) {
        try {
          const {strips, duration} = await videoStrips(referencePath, workDir, `ref-${assetMetadata.referencias.length}`);
          for (const strip of strips) parts.push(imagePart(strip));
          assetMetadata.referencias.push({nome: reference.name || path.basename(referencePath), tipo: 'vídeo', duracao: duration});
        } catch { /* referência sem strip não bloqueia o plano */ }
      }
    }

    if (!parts.length) {
      const keyVisual = path.resolve(__dirname, '..', '..', 'public', 'art', 'headphones-neon.webp');
      if (fs.existsSync(keyVisual)) {
        parts.push(imagePart(keyVisual));
        assetMetadata.referencias.push({nome: 'headphones-neon.webp', tipo: 'key-visual'});
      }
    }

    const musicPath = path.resolve(__dirname, '..', '..', 'public', 'music', 'pulso.wav');
    if (fs.existsSync(musicPath)) {
      assetMetadata.trilha = {nome: 'pulso.wav', bytes: fs.statSync(musicPath).size, nota: 'cama eletrônica padrão do estúdio — descreva uso no campo trilha'};
    }

    if (!openRouterConfigured()) {
      const plan = normalizePlan(null, project, {provider: 'fallback-sem-openrouter', error: 'OPENROUTER_API_KEY ausente'});
      fs.writeFileSync(path.join(workDir, 'creative-plan.json'), JSON.stringify(plan, null, 2));
      return plan;
    }

    const hasProductImage = assets.some((asset) => asset.publicPath && /\.(webp|png|jpe?g)$/i.test(asset.publicPath));
    parts.unshift({type: 'text', text: plannerPrompt({project, revision, transcript, assetMetadata, hasProductImage})});
    const result = await openRouterChatJson({parts, model: plannerModel(), maxTokens: 4200, temperature: 0.24});
    const plan = normalizePlan(result.data, project, {
      provider: 'openrouter',
      model: result.model,
      cost: result.usage?.cost
    });
    fs.writeFileSync(path.join(workDir, 'openrouter-plan-raw.json'), JSON.stringify({data: result.data, usage: result.usage, model: result.model}, null, 2));
    fs.writeFileSync(path.join(workDir, 'creative-plan.json'), JSON.stringify(plan, null, 2));
    return plan;
  } catch (error) {
    const plan = normalizePlan(null, project, {provider: 'fallback-erro-openrouter', error: error.message});
    fs.writeFileSync(path.join(workDir, 'creative-plan.json'), JSON.stringify(plan, null, 2));
    return plan;
  }
}

async function critiqueRenderedVideo(videoPath, plan) {
  if (!openRouterConfigured()) return null;
  const workDir = path.join(path.dirname(videoPath), 'critica');
  fs.mkdirSync(workDir, {recursive: true});
  const {strips} = await videoStrips(videoPath, workDir, 'render');
  const prompt = `Você é o diretor de criação deste estúdio avaliando o próprio filme renderizado — grade de quadros em ordem cronológica (esquerda→direita, cima→baixo).
Compare o resultado com o plano criativo e seja um diretor rigoroso: diga exatamente O QUE está errado, ONDE (segundo/cena) e COMO corrigir. Nada de elogio vazio. Responda SOMENTE JSON válido:
{
  "nota_0_a_10": 0,
  "aprovado": false,
  "parece_profissional": false,
  "problemas": ["problema específico com segundo aproximado"],
  "pontos_fortes": [],
  "correcoes_prioritarias": ["correção acionável, cena a cena"],
  "por_cena": [{"cena": "abertura", "nota": 0, "problema": "", "correcao": ""}],
  "veredito": "uma frase honesta de diretor"
}
Penalize visual infantil, tipografia fraca, elementos vetoriais artificiais, falta de foco no tema, excesso de texto, transições aleatórias, legendas ruins, dessincronia com a fala e CTA poluído.
Plano criativo: ${JSON.stringify({objetivo: plan?.objetivo, tom: plan?.tom, execucao: plan?.execucao, cenas: plan?.cenas, qualidade: plan?.qualidade}, null, 2)}`;
  const parts = [{type: 'text', text: prompt}];
  for (const strip of strips) parts.push(imagePart(strip));
  const result = await openRouterChatJson({
    parts,
    model: critiqueModel(),
    maxTokens: 2000,
    temperature: 0.08
  });
  return {...result.data, provider: 'openrouter', model: result.model, custo: result.usage?.cost};
}

module.exports = {buildCreativePlan, defaultCreativePlan, normalizePlan, createAnalysisProxy, probeMedia, critiqueRenderedVideo, frameStrip, videoStrips};
