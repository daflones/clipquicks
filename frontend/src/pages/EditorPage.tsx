import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft, ArrowRight, Bot, CheckCircle2, ChevronDown, Clapperboard, Download, FileText, Film, Library,
  Lock, Mic, PlayCircle, RefreshCw, Send, Sparkles, User, Wand2, XCircle
} from 'lucide-react';
import {api, mediaUrl, type Job, type Project, type ReferenceItem} from '../lib/api';
import {Badge, Button, Card, CardHeader, cx, EmptyState, SectionLabel, Spinner} from '../ui/primitives';
import {Stepper, type StepState} from '../ui/stepper';
import {Dropzone, SuggestionChips, SpotlightCard} from '../ui/extras';
import {StagedProgress} from '../components/StagedProgress';
import {VoicePicker} from '../components/VoicePicker';
import {HoverVideoCard} from '../components/HoverVideoCard';
import {AppShell} from '../ui/shell';

const TERMINAL = new Set(['concluido', 'falhou', 'interrompido']);
type StepId = 'roteiro' | 'narracao' | 'referencias' | 'producao' | 'entrega';

function stepStates(project: Project, jobs: Job[]): Record<StepId, StepState> {
  const hasScript = Boolean(project.script?.dialogue?.some((line) => line.text?.trim()));
  const hasNarration = Boolean(project.voiceoverPath);
  const done = jobs.some((job) => job.projectId === project.id && job.status === 'concluido');
  return {
    roteiro: hasScript ? 'done' : 'current',
    narracao: hasNarration ? 'done' : hasScript ? 'open' : 'locked',
    referencias: (project.references?.length ? 'done' : 'open') as StepState,
    producao: done ? 'done' : hasNarration ? 'open' : 'locked',
    entrega: done ? 'open' : 'locked'
  };
}

function firstIncomplete(states: Record<StepId, StepState>): StepId {
  const order: StepId[] = ['roteiro', 'narracao', 'referencias', 'producao', 'entrega'];
  for (const id of order) {
    if (states[id] === 'current' || states[id] === 'open') {
      if (id === 'referencias') continue; // opcional — não segura a cadência
      return id;
    }
  }
  return 'entrega';
}

/* ================= ROTEIRO ================= */
function StepRoteiro({project, onRefresh}: {project: Project; onRefresh: () => void}) {
  const [briefing, setBriefing] = useState(project.briefing || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const hasScript = Boolean(project.script?.dialogue?.length);

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      await api.generateScript(project.id, briefing || undefined);
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <Card>
        <CardHeader
          title="Briefing e roteiro"
          subtitle="A IA diretora escreve as falas pensando em vídeo — cada fala vira cena, cada pausa vira respiro."
          action={hasScript ? <Badge tone="mint"><CheckCircle2 size={11} /> roteiro pronto</Badge> : undefined}
        />
        <div className="px-5 pb-5 flex flex-col gap-3">
          <textarea
            value={briefing}
            onChange={(event) => setBriefing(event.target.value)}
            rows={3}
            placeholder="Descreva o vídeo: o que vende/ensina/conta, para quem, com que clima. Ex.: anúncio de 15s do meu curso de inglês para concursos, tom de autoridade acessível…"
            className="w-full px-3.5 py-3 rounded-xl bg-white/[0.05] border border-white/[0.09] text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-all focus:border-mint-400/50 focus:ring-2 focus:ring-mint-400/20 resize-y leading-relaxed"
          />
          <div className="flex items-center gap-3">
            <Button variant="primary" icon={<Wand2 size={15} />} loading={loading} onClick={generate}>
              {hasScript ? 'Reescrever roteiro com IA' : 'Escrever roteiro com IA'}
            </Button>
            {error ? <span className="text-xs text-danger-400">{error}</span> : null}
          </div>
        </div>
      </Card>

      {hasScript ? (
        <Card>
          <CardHeader title={`${project.script!.dialogue.length} falas`} subtitle={project.script!.premise || project.script!.hook} />
          <div className="px-5 pb-5 flex flex-col gap-2.5">
            {project.script!.dialogue.map((line, index) => {
              const character = project.script!.characters?.find((c) => c.id === line.speakerId);
              return (
                <div key={index} className="flex gap-3 items-start">
                  <span className="shrink-0 mt-0.5 flex items-center justify-center h-6 px-2 rounded-md bg-violeta-500/12 border border-violeta-500/25 text-violeta-400 text-[10.5px] font-bold uppercase tracking-wide">
                    {character?.name || line.speakerId}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-zinc-200 leading-relaxed">"{line.text}"</p>
                    {line.delivery ? <p className="text-[11px] text-zinc-500 mt-0.5 italic">leitura: {line.delivery}</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

/* ================= NARRAÇÃO ================= */
function StepNarracao({project, onRefresh}: {project: Project; onRefresh: () => void}) {
  const characters = useMemo(() => project.script?.characters?.length ? project.script.characters : [{id: 'narrador', name: 'Narrador', voiceDescription: ''}], [project.script]);
  const [voices, setVoices] = useState<Record<string, string>>({});
  const [activeChar, setActiveChar] = useState(characters[0]?.id || 'narrador');
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const narration = project.narration as {wordCount?: number; provider?: string; updatedAt?: string} | null | undefined;
  const hasNarration = Boolean(project.voiceoverPath);

  const generate = async () => {
    setGenerating(true);
    setMessage('');
    try {
      const result = await api.generateProjectNarration(project.id, voices);
      setMessage(`Narração gerada — ${result.words || '?'} palavras medidas com tempo exato.`);
      onRefresh();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const upload = async (file: File) => {
    setUploading(true);
    setMessage('');
    try {
      await api.uploadNarration(project.id, file);
      setMessage('Voz enviada — transcrevendo e medindo palavras com IA.');
      onRefresh();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const current = characters.find((c) => c.id === activeChar) || characters[0];

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      {hasNarration ? (
        <Card className="border-mint-400/25">
          <div className="px-5 py-4 flex items-center gap-3">
            <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-mint-400/12 border border-mint-400/25 text-mint-300">
              <CheckCircle2 size={18} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-zinc-100">Narração pronta{narration?.wordCount ? ` — ${narration.wordCount} palavras medidas` : ''}</p>
              <p className="text-[11.5px] text-zinc-500 mt-0.5">É o tempo exato dela que dita os cortes, as legendas e as deixas do vídeo.</p>
            </div>
            <audio controls src={mediaUrl(`/generated/${project.id}/${String(project.voiceoverPath).split(/[\\/]/).pop()}`)} className="h-9 w-52 opacity-90" />
          </div>
        </Card>
      ) : null}

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Gerar narração com IA" subtitle="Ouça o preview das vozes antes de escolher — clique no play." />
          <div className="px-5 pb-5 flex flex-col gap-4">
            {characters.length > 1 ? (
              <div className="flex gap-1.5 flex-wrap">
                {characters.map((character) => (
                  <button
                    key={character.id}
                    onClick={() => setActiveChar(character.id)}
                    className={cx(
                      'h-8 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer',
                      activeChar === character.id ? 'bg-violeta-500/15 border-violeta-500/40 text-violeta-300' : 'bg-white/[0.04] border-white/[0.08] text-zinc-500 hover:text-zinc-200'
                    )}
                  >
                    {character.name}
                  </button>
                ))}
              </div>
            ) : null}
            <VoicePicker
              characterLabel={current?.name}
              value={voices[activeChar] || null}
              onChange={(voiceId) => setVoices((prev) => ({...prev, [activeChar]: voiceId}))}
            />
            <Button variant="primary" icon={<Mic size={15} />} loading={generating} onClick={generate} disabled={!Object.keys(voices).length}>
              Gerar narração medida
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Ou envie sua própria voz" subtitle="A IA transcreve, mede cada palavra e compara com o roteiro — você vê a divergência." />
          <div className="px-5 pb-5 flex flex-col gap-4">
            <Dropzone compact={false} accept="audio/*,video/*" onFile={upload} hint="MP3, WAV, M4A ou até o vídeo da gravação" />
            {uploading ? (
              <div className="flex items-center gap-2 text-sm text-zinc-400"><Spinner size={15} /> Enviando e analisando…</div>
            ) : null}
            {message ? <p className="text-xs text-zinc-400 leading-relaxed border-l-2 border-mint-400/40 pl-3">{message}</p> : null}
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Guia de leitura</p>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Antes de gravar, abra o guia de leitura: ele diz o tom, as pausas e as ênfases de cada fala — sua narração sai dirigida, não improvisada.
              </p>
              <ReadingGuideLink project={project} />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function ReadingGuideLink({project}: {project: Project}) {
  const [open, setOpen] = useState(false);
  const [guide, setGuide] = useState<{lines: Array<{index: number; speaker: string; text: string; instruction: string; pauseAfterMs: number}>; targetWpm: number; estimatedSeconds: number} | null>(null);
  const load = async () => {
    if (!open && !guide) {
      try {
        const data = await api.readingGuide(project.id);
        setGuide(data.guide as never);
      } catch {
        setGuide(null);
      }
    }
    setOpen(!open);
  };
  return (
    <div className="mt-2.5">
      <button onClick={load} className="flex items-center gap-1.5 text-xs font-semibold text-mint-300 hover:text-mint-200 transition-colors cursor-pointer">
        <ChevronDown size={13} className={cx('transition-transform', open && 'rotate-180')} /> {open ? 'Fechar guia' : 'Abrir guia de leitura'}
      </button>
      {open && guide ? (
        <div className="mt-2.5 flex flex-col gap-2 animate-fade-in">
          <p className="text-[11px] text-zinc-500">ritmo alvo: ~{guide.targetWpm} palavras/min · duração estimada {guide.estimatedSeconds.toFixed(0)}s</p>
          {guide.lines.map((line) => (
            <div key={line.index} className="rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2">
              <p className="text-xs text-zinc-300">"{line.text}"</p>
              <p className="text-[11px] text-mint-300/90 mt-1">{line.instruction}{line.pauseAfterMs ? ` Pausa de ${(line.pauseAfterMs / 1000).toFixed(1)}s depois.` : ''}</p>
            </div>
          ))}
        </div>
      ) : open ? (
        <p className="text-[11px] text-zinc-600 mt-2">Guia indisponível — gere o roteiro primeiro.</p>
      ) : null}
    </div>
  );
}

/* ================= REFERÊNCIAS ================= */
function StepReferencias({project, onRefresh}: {project: Project; onRefresh: () => void}) {
  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const attached = new Set(project.references || []);

  const load = useCallback(() => {
    api.references().then((data) => setReferences(data.references || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const toggle = async (id: string) => {
    const next = attached.has(id) ? [...attached].filter((item) => item !== id) : [...attached, id];
    await api.attachReferences(project.id, next).catch(() => {});
    onRefresh();
  };

  const analyze = async (id: string) => {
    setAnalyzingId(id);
    try {
      await api.analyzeReference(id);
      load();
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <Card>
        <CardHeader
          title="Referências de estilo"
          subtitle="A IA assiste aos vídeos que você admira e extrai a ficha de estilo — ritmo, paleta, movimento. O estilo inspira; o conteúdo nunca é copiado."
          action={<Badge tone="violet">{attached.size} anexada{attached.size === 1 ? '' : 's'}</Badge>}
        />
      </Card>
      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => <div key={i} className="aspect-video rounded-xl shimmer-line" />)}
        </div>
      ) : references.length ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {references.slice(0, 12).map((reference, index) => {
            const isAttached = attached.has(reference.id);
            return (
              <SpotlightCard key={reference.id} className="overflow-hidden animate-fade-up" style={{animationDelay: `${index * 60}ms`}}>
                <HoverVideoCard src={null} poster={reference.thumb ? mediaUrl(reference.thumb) : null} duration={reference.duration} className="aspect-video rounded-none border-0" />
                <div className="p-3.5">
                  <p className="text-xs font-medium text-zinc-300 truncate" title={reference.name}>{reference.name}</p>
                  {reference.analysis?.resumo ? <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">{reference.analysis.resumo}</p> : null}
                  <div className="mt-2.5 flex items-center gap-2">
                    <Button size="sm" variant={isAttached ? 'outline' : 'glass'} onClick={() => toggle(reference.id)}>
                      {isAttached ? 'Anexada' : 'Anexar'}
                    </Button>
                    {!reference.analysis ? (
                      <Button size="sm" variant="ghost" loading={analyzingId === reference.id} onClick={() => analyze(reference.id)}>
                        Analisar estilo
                      </Button>
                    ) : (
                      <Badge tone="mint">ficha pronta</Badge>
                    )}
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Library size={30} />}
          title="Nenhuma referência encontrada"
          hint="Baixe vídeos que você admira com o SaveClip — eles aparecem aqui automaticamente."
        />
      )}
    </div>
  );
}

/* ================= PRODUÇÃO ================= */
function StepProducao({project, jobs, onRefresh}: {project: Project; jobs: Job[]; onRefresh: () => void}) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const projectJobs = useMemo(
    () => jobs.filter((job) => job.projectId === project.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [jobs, project.id]
  );
  const activeJob = projectJobs.find((job) => !TERMINAL.has(job.status));
  const lastJob = projectJobs[0];
  const plan = (activeJob || lastJob)?.creativeAnalysis;

  const start = async () => {
    setStarting(true);
    setError('');
    try {
      await api.startRender(project.id);
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <Card>
        <CardHeader
          title="Render do vídeo"
          subtitle="O pipeline inteiro: direção criativa com IA, plano de deixas, render quadro a quadro, verificação técnica e crítica do diretor."
        />
        <div className="px-5 pb-5">
          {activeJob ? (
            <StagedProgress job={activeJob} />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 flex-wrap">
                <Button variant="primary" size="lg" icon={<Film size={16} />} loading={starting} onClick={start}>
                  Renderizar prévia de 15s
                </Button>
                {error ? <span className="text-xs text-danger-400 max-w-sm">{error}</span> : null}
              </div>
              {lastJob && TERMINAL.has(lastJob.status) && lastJob.status !== 'concluido' ? (
                <div className="pt-2 border-t border-white/[0.06]">
                  <StagedProgress job={lastJob} onRetry={start} />
                </div>
              ) : null}
            </div>
          )}
        </div>
      </Card>

      {/* Direção do estúdio — o que a IA decidiu */}
      {plan ? (
        <Card>
          <CardHeader
            title="Direção do estúdio"
            subtitle={`${plan.provider || 'ia'} · ${plan.model || 'modelo'}${plan.custo ? ` · US$ ${plan.custo.toFixed(4)}` : ''}`}
          />
          <div className="px-5 pb-5 flex flex-col gap-4">
            {plan.objetivo ? <p className="text-sm text-zinc-300 leading-relaxed border-l-2 border-mint-400/40 pl-3">{plan.objetivo}</p> : null}
            {plan.execucao?.length ? (
              <div>
                <SectionLabel className="mb-2">Passos de montagem</SectionLabel>
                <ol className="flex flex-col gap-1.5">
                  {plan.execucao.slice(0, 8).map((step, index) => (
                    <li key={index} className="flex gap-2.5 text-[13px] text-zinc-400 leading-relaxed">
                      <span className="shrink-0 font-display font-bold text-mint-400/70 tabular-nums text-xs mt-0.5">{index + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            {plan.cenas?.length ? (
              <div>
                <SectionLabel className="mb-2">Cenas dirigidas</SectionLabel>
                <div className="grid sm:grid-cols-2 gap-2">
                  {plan.cenas.slice(0, 5).map((cena, index) => (
                    <div key={index} className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-mint-300">{cena.papel}</span>
                        <span className="text-[10px] text-zinc-500 tabular-nums">{cena.inicio}–{cena.fim}s</span>
                      </div>
                      {cena.headline ? <p className="text-[13px] font-semibold text-zinc-100 mt-1">{cena.headline}</p> : null}
                      {cena.oQueFazer ? <p className="text-[11.5px] text-zinc-400 mt-1 leading-relaxed"><em className="text-zinc-500 not-italic font-semibold">o quê:</em> {cena.oQueFazer}</p> : null}
                      {cena.comoFazer ? <p className="text-[11.5px] text-zinc-400 mt-0.5 leading-relaxed"><em className="text-zinc-500 not-italic font-semibold">como:</em> {cena.comoFazer}</p> : null}
                      {cena.elementos?.length ? <p className="text-[11px] text-mint-300/80 mt-1">{cena.elementos.join(' · ')}</p> : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

/* ================= ENTREGA ================= */
function StepEntrega({project, jobs}: {project: Project; jobs: Job[]}) {
  const projectJobs = useMemo(
    () => jobs.filter((job) => job.projectId === project.id && job.status === 'concluido').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [jobs, project.id]
  );
  const job = projectJobs[0];
  const artifact = job?.artifacts?.[0];
  const critique = job?.qualityCritique;

  if (!job || !artifact) {
    return <EmptyState icon={<PlayCircle size={30} />} title="Nenhum vídeo pronto ainda" hint="Quando o render concluir, o player, a crítica do diretor e o pacote de áudio aparecem aqui." />;
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div className="grid lg:grid-cols-[minmax(0,420px)_1fr] gap-5">
        <Card className="overflow-hidden">
          <video key={artifact.url} src={mediaUrl(artifact.url)} controls playsInline className="w-full aspect-[9/16] max-h-[520px] bg-black object-contain" />
          <div className="px-4 py-3 flex items-center gap-2">
            <Button size="sm" variant="glass" icon={<Download size={13} />} onClick={() => window.open(mediaUrl(artifact.url), '_blank')}>
              Baixar MP4
            </Button>
            <span className="text-[11px] text-zinc-500 truncate">{artifact.filename}</span>
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          {critique ? (
            <Card>
              <CardHeader
                title="Crítica do diretor"
                subtitle={critique.veredito}
                action={
                  <span className={cx(
                    'flex items-center justify-center w-12 h-12 rounded-2xl font-display font-bold text-xl border',
                    (critique.nota_0_a_10 || 0) >= 7 ? 'bg-mint-400/12 border-mint-400/30 text-mint-300' : (critique.nota_0_a_10 || 0) >= 5 ? 'bg-ouro-400/12 border-ouro-400/30 text-ouro-400' : 'bg-danger-500/12 border-danger-400/30 text-danger-400'
                  )}>
                    {critique.nota_0_a_10 ?? '–'}
                  </span>
                }
              />
              <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
                {critique.problemas?.length ? (
                  <div>
                    <SectionLabel className="mb-2 text-danger-400/80">Problemas</SectionLabel>
                    <ul className="flex flex-col gap-1.5">
                      {critique.problemas.slice(0, 5).map((item, index) => (
                        <li key={index} className="flex gap-2 text-xs text-zinc-400 leading-relaxed"><XCircle size={12} className="shrink-0 mt-0.5 text-danger-400/70" />{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {critique.correcoes_prioritarias?.length ? (
                  <div>
                    <SectionLabel className="mb-2 text-mint-400/80">Correções</SectionLabel>
                    <ul className="flex flex-col gap-1.5">
                      {critique.correcoes_prioritarias.slice(0, 5).map((item, index) => (
                        <li key={index} className="flex gap-2 text-xs text-zinc-400 leading-relaxed"><CheckCircle2 size={12} className="shrink-0 mt-0.5 text-mint-400/70" />{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
              {(job.qaLoop?.length ?? 0) > 1 ? (
                <div className="px-5 pb-5">
                  <SectionLabel className="mb-2 text-zinc-500">Ciclo de reparo — prova da melhoria</SectionLabel>
                  <div className="flex items-center gap-2 flex-wrap">
                    {job.qaLoop!.map((attempt, index) => (
                      <div key={index} className="flex items-center gap-2">
                        {index > 0 ? <span className="text-zinc-600 text-xs">→</span> : null}
                        <span className={cx(
                          'px-2.5 py-1 rounded-lg border text-[11px] font-medium',
                          attempt.aprovado
                            ? 'bg-mint-400/10 border-mint-400/25 text-mint-300'
                            : 'bg-ouro-400/10 border-ouro-400/25 text-ouro-400'
                        )}>
                          v{attempt.tentativa} · nota {attempt.nota ?? '–'}{index === job.qaLoop!.length - 1 ? ' · entregue' : ' · reparada'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-500 leading-relaxed">
                    A crítica reprovou a primeira versão e o diretor reescreveu o plano endereçando cada correção — o vídeo entregue é a versão reparada.
                  </p>
                </div>
              ) : null}
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Entrega profissional" subtitle="O MP4 é verificado por ffprobe antes de exportar — codec, dimensões, duração e áudio conferidos." />
            <div className="px-5 pb-5 flex flex-wrap gap-2">
              {(job.verification?.checks as Array<{id: string; ok: boolean; detail?: unknown}> | undefined)?.map((check) => (
                <Badge key={check.id} tone={check.ok ? 'mint' : 'danger'}>
                  {check.ok ? <CheckCircle2 size={10} /> : <XCircle size={10} />} {check.id}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ================= CHAT COPILOTO ================= */
function ChatCopilot({project, onRefresh, step}: {project: Project; onRefresh: () => void; step: StepId}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const messages = project.messages || [];

  useEffect(() => {
    listRef.current?.scrollTo({top: listRef.current.scrollHeight});
  }, [messages.length]);

  const chips = useMemo(() => {
    if (step === 'roteiro') return ['reescreve o gancho mais curto', 'tom mais premium', 'adiciona urgência no CTA'];
    if (step === 'producao') return ['me mostra uma prévia de 15 segundos'];
    return ['deixa o produto mais neon entre 6 e 9 segundos', 'volta a primeira versão'];
  }, [step]);

  const send = async (value: string) => {
    const content = value.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      await api.sendMessage(project.id, content);
      setText('');
      onRefresh();
    } catch {
      // silencia — a mensagem de erro volta no histórico
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-white/[0.07] flex items-center gap-2">
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-violeta-500/15 border border-violeta-500/25 text-violeta-400">
          <Bot size={14} />
        </span>
        <div>
          <p className="text-[13px] font-semibold text-zinc-100">Copiloto do estúdio</p>
          <p className="text-[10.5px] text-zinc-500">edição por conversa, com memória de versões</p>
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3 min-h-0">
        {messages.length ? (
          messages.slice(-30).map((message) => (
            <div key={message.id} className={cx('flex gap-2.5 animate-fade-in', message.role === 'user' && 'flex-row-reverse')}>
              <span className={cx(
                'shrink-0 flex items-center justify-center w-6 h-6 rounded-lg text-[10px]',
                message.role === 'user' ? 'bg-white/[0.08] text-zinc-400' : 'bg-violeta-500/15 text-violeta-400'
              )}>
                {message.role === 'user' ? <User size={12} /> : <Bot size={12} />}
              </span>
              <div className={cx(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed',
                message.role === 'user' ? 'bg-mint-400/12 text-zinc-100 rounded-tr-md' : 'bg-white/[0.05] border border-white/[0.07] text-zinc-300 rounded-tl-md'
              )}>
                {message.text}
                {message.kind === 'pipeline-gate' ? (
                  <span className="block mt-1.5 text-[11px] text-ouro-400 font-medium">passo fora da cadência</span>
                ) : null}
              </div>
            </div>
          ))
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
            <Sparkles size={22} className="text-zinc-600 mb-2" />
            <p className="text-xs text-zinc-500 max-w-[200px] leading-relaxed">Peça ajustes por conversa — cada mudança vira uma revisão reversível.</p>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-white/[0.07]">
        <SuggestionChips className="mb-2.5" suggestions={chips} onPick={(chip) => send(chip)} />
        <div className="relative">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                send(text);
              }
            }}
            rows={2}
            placeholder="Peça um ajuste, uma prévia, uma variação…"
            className="w-full px-3.5 py-2.5 pr-11 rounded-xl bg-white/[0.05] border border-white/[0.09] text-[13px] text-zinc-100 placeholder:text-zinc-600 outline-none transition-all focus:border-mint-400/50 focus:ring-2 focus:ring-mint-400/20 resize-none leading-relaxed"
          />
          <button
            onClick={() => send(text)}
            disabled={!text.trim() || sending}
            className="absolute right-2 bottom-2.5 flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-b from-mint-300 to-mint-500 text-ink-950 shadow-[0_2px_10px_rgb(118_228_189/0.35)] transition-all hover:brightness-110 active:scale-95 disabled:opacity-30 disabled:shadow-none cursor-pointer"
            aria-label="Enviar"
          >
            {sending ? <Spinner size={14} className="text-ink-950" /> : <Send size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================= PÁGINA ================= */
export function EditorPage({route}: {route: string}) {
  const projectId = route.split('/')[2];
  const [project, setProject] = useState<Project | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [step, setStep] = useState<StepId | null>(null);
  const [notFound, setNotFound] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [projectData, jobsData] = await Promise.all([api.project(projectId), api.jobs().catch(() => ({jobs: [] as Job[]}))]);
      setProject(projectData.project);
      setJobs(jobsData.jobs || []);
    } catch {
      setNotFound(true);
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 3500);
    return () => clearInterval(timer);
  }, [refresh]);

  const states = project ? stepStates(project, jobs) : null;
  useEffect(() => {
    if (states && step === null) setStep(firstIncomplete(states));
  }, [states, step]);

  if (notFound) {
    return (
      <AppShell route="/editor" topbar={<span className="text-sm text-zinc-400">Projeto não encontrado</span>}>
        <EmptyState icon={<FileText size={28} />} title="Projeto não encontrado" action={<Button onClick={() => (window.location.hash = '#/dashboard')}>Voltar ao painel</Button>} />
      </AppShell>
    );
  }

  if (!project || !states) {
    return (
      <AppShell route="/editor">
        <div className="h-full flex items-center justify-center"><Spinner size={24} /></div>
      </AppShell>
    );
  }

  const activeStep = step || firstIncomplete(states);
  const steps = [
    {id: 'roteiro' as const, label: 'Roteiro', hint: states.roteiro === 'done' ? 'pronto' : 'falas e cenas', icon: <FileText size={13} />, state: states.roteiro},
    {id: 'narracao' as const, label: 'Narração', hint: states.narracao === 'locked' ? 'precisa do roteiro' : states.narracao === 'done' ? 'medida' : 'voz e tempos', icon: <Mic size={13} />, state: states.narracao},
    {id: 'referencias' as const, label: 'Referências', hint: 'opcional · estilo', icon: <Library size={13} />, state: states.referencias},
    {id: 'producao' as const, label: 'Produção', hint: states.producao === 'locked' ? 'precisa da narração' : 'render do vídeo', icon: <Film size={13} />, state: states.producao},
    {id: 'entrega' as const, label: 'Entrega', hint: states.entrega === 'locked' ? 'após o render' : 'player e crítica', icon: <PlayCircle size={13} />, state: states.entrega}
  ];

  return (
    <AppShell
      route="/editor"
      topbar={
        <>
          <a href="#/dashboard" className="flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-all" title="Voltar ao painel">
            <ArrowLeft size={16} />
          </a>
          <div className="min-w-0 mr-2">
            <h1 className="font-display font-semibold text-[15px] text-zinc-100 truncate">{project.title}</h1>
          </div>
          <div className="flex-1 flex justify-center min-w-0 overflow-x-auto">
            <Stepper steps={steps} onSelect={(id) => setStep(id as StepId)} />
          </div>
          <Badge tone="zinc" className="hidden lg:inline-flex">{project.durationSeconds || 30}s · 9:16</Badge>
        </>
      }
    >
      <div className="h-[calc(100vh-56px)] flex min-h-0">
        {/* área do passo */}
        <div className="flex-1 min-w-0 overflow-y-auto p-6">
          {/* banner do passo travado */}
          {(activeStep === 'narracao' && states.narracao === 'locked') || (activeStep === 'producao' && states.producao === 'locked') ? (
            <div className="mb-4 glass rounded-xl px-4 py-3 flex items-center gap-3 animate-fade-in">
              <Lock size={14} className="text-ouro-400 shrink-0" />
              <p className="text-xs text-zinc-400">
                {activeStep === 'narracao'
                  ? 'A narração só existe depois do roteiro — escreva as falas primeiro. É a ordem do estúdio: texto, depois voz, depois imagem.'
                  : 'O vídeo só é criado depois da narração medida — é o tempo da fala que dita os cortes e as legendas.'}
              </p>
            </div>
          ) : null}

          {activeStep === 'roteiro' ? <StepRoteiro project={project} onRefresh={refresh} /> : null}
          {activeStep === 'narracao' ? <StepNarracao project={project} onRefresh={refresh} /> : null}
          {activeStep === 'referencias' ? <StepReferencias project={project} onRefresh={refresh} /> : null}
          {activeStep === 'producao' ? <StepProducao project={project} jobs={jobs} onRefresh={refresh} /> : null}
          {activeStep === 'entrega' ? <StepEntrega project={project} jobs={jobs} /> : null}

          {/* continuar para o próximo passo */}
          {states[activeStep] === 'done' && activeStep !== 'entrega' ? (
            <div className="mt-6 flex justify-end animate-fade-in">
              <Button
                variant="outline"
                icon={<ArrowRight size={14} />}
                onClick={() => {
                  const order: StepId[] = ['roteiro', 'narracao', 'referencias', 'producao', 'entrega'];
                  const next = order[order.indexOf(activeStep) + 1];
                  if (next && states[next] !== 'locked') setStep(next);
                  else if (next) setStep(next);
                }}
              >
                Avançar para {activeStep === 'roteiro' ? 'narração' : activeStep === 'narracao' ? 'referências' : activeStep === 'referencias' ? 'produção' : 'entrega'}
              </Button>
            </div>
          ) : null}
        </div>

        {/* copiloto */}
        <aside className="w-[340px] shrink-0 border-l border-white/[0.07] glass-strong hidden xl:flex flex-col">
          <ChatCopilot project={project} onRefresh={refresh} step={activeStep} />
        </aside>
      </div>
    </AppShell>
  );
}
