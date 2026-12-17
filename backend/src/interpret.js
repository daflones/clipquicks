function normalizar(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extrairIntervalo(text) {
  const match = String(text).match(/(?:entre|de)?\s*(\d+(?:[.,]\d+)?)\s*(?:e|a|ate|até)\s*(\d+(?:[.,]\d+)?)\s*(?:seg|segundos|s)?/i);
  if (!match) return null;
  return [Number(match[1].replace(',', '.')), Number(match[2].replace(',', '.'))];
}

function interpretarMensagem(project, texto) {
  const raw = String(texto || '').trim();
  const t = normalizar(raw);
  const revision = project.revisions.find((item) => item.id === project.activeRevisionId) || project.revisions[0];

  if (!raw) {
    return {
      kind: 'clarification',
      reply: 'Não entendi o pedido. Escreva, por exemplo: “Me mostra os primeiros 15 segundos” ou “Entre 6 e 9 segundos, deixa o produto mais neon e cinematográfico”.'
    };
  }

  if ((t.includes('me mostra') || t.includes('mostra') || t.includes('mostrar') || t.includes('previ')) && t.includes('15')) {
    return {
      kind: 'preview',
      reply: 'Vou gerar uma prévia real de 15 segundos da revisão atual, usando a abertura do projeto.',
      preview: {mode: 'abertura', start: 0, duration: 15, revisionId: revision.id}
    };
  }

  if (t.includes('volta') || t.includes('voltar') || t.includes('primeira versao') || t.includes('versao anterior')) {
    const first = project.revisions[0];
    return {
      kind: 'activate-revision',
      revisionId: first.id,
      reply: 'Voltei para a primeira versão. As revisões continuam salvas para comparação.'
    };
  }

  const intervalo = extrairIntervalo(raw);
  const pedeNeon = t.includes('neon') || t.includes('3d') || t.includes('profundidade');
  const pedeFlat = t.includes('flat') || t.includes('original') || t.includes('de frente');
  const mexeProduto = t.includes('disco') || t.includes('produto') || t.includes('fone') || t.includes('campanha pulso') || intervalo?.[0] === 6;
  const pedeBaixar = t.includes('baixa') || t.includes('baixar') || t.includes('reduz') || t.includes('diminui');
  const alvoAudio = t.includes('trilha') || t.includes('musica') || t.includes('som');
  const final = t.includes('final') || t.includes('tres segundos finais') || t.includes('3 segundos finais') || t.includes('12');

  const operations = [];
  const changes = {};
  if (mexeProduto && (pedeNeon || pedeFlat)) {
    const alvo = intervalo || [6, 9];
    operations.push({
      type: 'visual-treatment',
      target: 'produto-central',
      interval: alvo,
      from: revision.changes.heroTreatment,
      to: pedeNeon ? 'neon' : 'flat',
      reason: 'Pedido explícito de mudança do tratamento visual do produto.'
    });
    changes.heroTreatment = pedeNeon ? 'neon' : 'flat';
  }

  if (pedeBaixar && alvoAudio && final) {
    operations.push({
      type: 'audio-gain',
      target: 'trilha',
      interval: [12, 15],
      gainDb: -9,
      reason: 'Reduzir a música apenas no trecho final, preservando voz e CTA.'
    });
    changes.musicDipFinal = true;
  }

  if (operations.length) {
    const partes = [];
    if (changes.heroTreatment) partes.push(`o produto passa para ${changes.heroTreatment === 'neon' ? 'neon cinematográfico' : 'flat'} no trecho indicado`);
    if (changes.musicDipFinal) partes.push('a trilha desce 9 dB somente entre 12 e 15 s');
    return {
      kind: 'edit-proposal',
      reply: `Entendi: ${partes.join(' e ')}. Vou manter o restante da montagem igual e renderizar uma prévia B de 15 segundos para comparar.`,
      proposal: {
        baseRevisionId: revision.id,
        operations,
        changes,
        reversible: true,
        scope: 'trecho-localizado'
      },
      preview: {mode: 'abertura', start: 0, duration: 15}
    };
  }

  if (t.includes('muda') || t.includes('mudar') || t.includes('isso') || t.includes('ai')) {
    return {
      kind: 'clarification',
      reply: 'Posso alterar só esse trecho, mas preciso do alvo: é o produto entre 6 e 9 s, a trilha nos 3 s finais, ou uma legenda específica?'
    };
  }

  return {
    kind: 'note',
    reply: 'Recebi. Esse pedido ainda não corresponde a uma operação implementada; as ações disponíveis agora são prévia de 15 s, tratamento do produto em 6–9 s, redução da trilha no final e voltar à primeira versão.'
  };
}

module.exports = {interpretarMensagem, extrairIntervalo};
