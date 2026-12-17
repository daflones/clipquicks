import {useEffect, useMemo, useState} from 'react';
import {ArrowRight, Clapperboard, Film, FolderOpen, Plus, Search} from 'lucide-react';
import {api, mediaUrl, type Job, type Project} from '../lib/api';
import {Badge, Button, cx, Input} from '../ui/primitives';
import {SpotlightCard, SuggestionChips, AnimatedNumber} from '../ui/extras';
import {HoverVideoCard} from '../components/HoverVideoCard';
import {AppShell} from '../ui/shell';

function timeAgo(iso?: string) {
  if (!iso) return '';
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `há ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  return `há ${Math.floor(hours / 24)}d`;
}

const TERMINAL = new Set(['concluido', 'falhou', 'interrompido']);

function projectStage(project: Project): {label: string; tone: 'mint' | 'violet' | 'zinc' | 'gold'} {
  const hasScript = Boolean(project.script?.dialogue?.some((line) => line.text?.trim()));
  const hasNarration = Boolean(project.voiceoverPath);
  if (!hasScript) return {label: 'roteiro pendente', tone: 'zinc'};
  if (!hasNarration) return {label: 'pronto p/ narrar', tone: 'violet'};
  return {label: 'pronto p/ render', tone: 'mint'};
}

function ProjectCard({project, jobs, index}: {project: Project; jobs: Job[]; index: number}) {
  const projectJobs = useMemo(
    () => jobs.filter((job) => job.projectId === project.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [jobs, project.id]
  );
  const activeJob = projectJobs.find((job) => !TERMINAL.has(job.status));
  const lastDone = projectJobs.find((job) => job.status === 'concluido');
  const artifact = lastDone?.artifacts?.[0];
  const stage = projectStage(project);

  return (
    <SpotlightCard className="overflow-hidden animate-fade-up cursor-pointer group" style={{animationDelay: `${index * 70}ms`}}>
      <div onClick={() => (window.location.hash = `#/editor/${project.id}`)}>
        <HoverVideoCard
          src={artifact ? mediaUrl(artifact.url) : null}
          className="aspect-video rounded-none border-0 border-b border-white/[0.07]"
          overlay={
            activeJob ? (
              <div className="bg-ink-950/80 backdrop-blur-sm px-3 py-2">
                <div className="flex items-center justify-between text-[10px] font-semibold">
                  <span className="text-mint-300 uppercase tracking-wide">{activeJob.stageLabel || 'processando'}</span>
                  <span className="text-zinc-300 tabular-nums">{activeJob.progress}%</span>
                </div>
                <div className="mt-1 h-1 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-mint-500 to-mint-300 transition-all duration-500" style={{width: `${activeJob.progress}%`}} />
                </div>
              </div>
            ) : undefined
          }
        />
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-semibold text-[15px] text-zinc-100 leading-snug line-clamp-2 group-hover:text-mint-200 transition-colors">{project.title}</h3>
            <Badge tone={activeJob ? 'gold' : stage.tone}>{activeJob ? 'renderizando' : stage.label}</Badge>
          </div>
          <div className="mt-2.5 flex items-center gap-3 text-[11px] text-zinc-500">
            <span>{timeAgo((project as {updatedAt?: string}).updatedAt || (project as {createdAt?: string}).createdAt)}</span>
            <span className="flex items-center gap-1"><Film size={11} /> {project.durationSeconds || 30}s</span>
            {project.script?.dialogue?.length ? <span>{project.script.dialogue.length} falas</span> : null}
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}

export function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [projectsData, jobsData] = await Promise.all([api.projects(), api.jobs().catch(() => ({jobs: []}))]);
        if (!alive) return;
        setProjects(projectsData.projects || []);
        setJobs(jobsData.jobs || []);
      } catch {
        // backend fora — mostra vazio
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const filtered = useMemo(() => {
    const sorted = [...projects].sort((a, b) => String((b as {updatedAt?: string}).updatedAt || '').localeCompare(String((a as {updatedAt?: string}).updatedAt || '')));
    if (!search.trim()) return sorted;
    const term = search.toLowerCase();
    return sorted.filter((project) => project.title.toLowerCase().includes(term) || project.briefing?.toLowerCase().includes(term));
  }, [projects, search]);

  const activeRenders = jobs.filter((job) => !TERMINAL.has(job.status)).length;
  const doneRenders = jobs.filter((job) => job.status === 'concluido').length;

  const suggestions = useMemo(() => {
    const base = ['anúncio de 15s para produto físico', 'reel educativo com minha voz clonada', 'vídeo de vendas com referência de estilo'];
    if (projects.length && projects[0].briefing) base.unshift(`continuar: ${projects[0].title.slice(0, 40)}`);
    return base.slice(0, 3);
  }, [projects]);

  return (
    <AppShell
      route="/dashboard"
      topbar={
        <>
          <h1 className="font-display font-semibold text-[15px] text-zinc-100">Painel</h1>
          <div className="flex-1" />
          {/* busca que expande ao focar (ref: animated-search-bar) */}
          <div className={cx('relative transition-all duration-300 ease-out', searchFocused ? 'w-72' : 'w-44')}>
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Buscar projeto…"
              className="pl-8.5 h-9 text-[13px]"
              style={{paddingLeft: 32}}
            />
          </div>
          <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={() => (window.location.hash = '#/novo')}>
            Novo vídeo
          </Button>
        </>
      }
    >
      <div className="p-6 max-w-[1400px]">
        {/* stats compactos */}
        <div className="grid grid-cols-3 gap-3 max-w-xl mb-8 animate-fade-up">
          {[
            {label: 'projetos', value: projects.length},
            {label: 'renders ativos', value: activeRenders, accent: true},
            {label: 'renders prontos', value: doneRenders}
          ].map((stat) => (
            <div key={stat.label} className="glass rounded-xl px-4 py-3">
              <div className={cx('font-display font-bold text-2xl tabular-nums', stat.accent && stat.value ? 'text-mint-300' : 'text-zinc-100')}>
                <AnimatedNumber value={stat.value} />
              </div>
              <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-semibold mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="glass rounded-2xl overflow-hidden">
                <div className="aspect-video shimmer-line" />
                <div className="p-4"><div className="h-4 w-2/3 rounded shimmer-line" /><div className="h-3 w-1/3 rounded shimmer-line mt-2" /></div>
              </div>
            ))}
          </div>
        ) : filtered.length ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {/* card de novo projeto com halo */}
            <button
              onClick={() => (window.location.hash = '#/novo')}
              className="group rounded-2xl border border-dashed border-white/[0.14] hover:border-mint-400/40 transition-all duration-300 flex flex-col items-center justify-center gap-3 min-h-[240px] cursor-pointer hover:bg-mint-400/[0.03] hover:shadow-[0_0_50px_rgb(118_228_189/0.07)] animate-fade-up ring-interactive"
            >
              <span className="flex items-center justify-center w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/[0.09] text-zinc-500 group-hover:text-mint-300 group-hover:bg-mint-400/10 group-hover:border-mint-400/25 transition-all duration-300 group-hover:scale-110">
                <Plus size={22} />
              </span>
              <span className="text-sm font-medium text-zinc-500 group-hover:text-zinc-200 transition-colors">Novo vídeo em motion</span>
            </button>
            {filtered.map((project, index) => (
              <ProjectCard key={project.id} project={project} jobs={jobs} index={index + 1} />
            ))}
          </div>
        ) : (
          <div className="glass rounded-3xl py-20 px-8 text-center animate-fade-up">
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-mint-400/10 border border-mint-400/20 text-mint-300 mb-5">
              <Clapperboard size={28} />
            </span>
            <h2 className="font-display font-bold text-2xl text-zinc-100">Seu estúdio está pronto</h2>
            <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
              Descreva uma ideia em uma frase — a IA dirige, narra, edita e entrega o vídeo verificado.
            </p>
            <div className="mt-6 flex justify-center">
              <Button variant="primary" size="lg" icon={<ArrowRight size={16} />} onClick={() => (window.location.hash = '#/novo')}>
                Criar primeiro vídeo
              </Button>
            </div>
            <div className="mt-8">
              <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-semibold mb-3">ou comece de uma sugestão</p>
              <SuggestionChips
                className="justify-center"
                suggestions={suggestions}
                onPick={() => (window.location.hash = '#/novo')}
              />
            </div>
          </div>
        )}

        {!loading && filtered.length > 0 && !search && (
          <div className="mt-10 flex items-center gap-3 text-zinc-600 text-xs">
            <FolderOpen size={13} />
            <span>Exportações salvas em <code className="text-zinc-500">exportação/</code> com stems, legendas e manifesto de qualidade.</span>
          </div>
        )}
      </div>
    </AppShell>
  );
}
