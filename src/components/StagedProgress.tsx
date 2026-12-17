import {useEffect, useMemo, useState} from 'react';
import {Check, RotateCcw, XCircle} from 'lucide-react';
import {cx, Button} from '../ui/primitives';
import type {Job} from '../lib/api';

// Estágios do pipeline com pesos — espelha o backend (renderQueue.js STAGES).
// O rótulo do estágio atual "cavalga" a cabeça do fill (padrão staged-progress-bar).
const PIPELINE_STAGES: Array<{id: string; label: string; peso: number}> = [
  {id: 'analisando-narracao', label: 'Narração', peso: 8},
  {id: 'direcao-criativa-ia', label: 'Direção IA', peso: 8},
  {id: 'plano-de-deixas', label: 'Deixas', peso: 4},
  {id: 'renderizando', label: 'Renderizando', peso: 60},
  {id: 'verificando', label: 'Verificação', peso: 6},
  {id: 'critica-ia', label: 'Crítica', peso: 6},
  {id: 'pacote-de-audio', label: 'Áudio', peso: 4},
  {id: 'exportando', label: 'Exportação', peso: 4}
];

const ORDER = PIPELINE_STAGES.map((stage) => stage.id);

function stageIndex(status: string) {
  if (status === 'na-fila') return -1;
  if (status === 'gerando-narracao') return 0;
  const index = ORDER.indexOf(status);
  return index;
}

function elapsed(at?: string) {
  if (!at) return '';
  const seconds = Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}min${seconds % 60 ? ` ${seconds % 60}s` : ''}`;
}

function useTicker(active: boolean) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setTick((tick) => tick + 1), 1000);
    return () => clearInterval(timer);
  }, [active]);
}

export function StagedProgress({job, onRetry}: {job: Job; onRetry?: () => void}) {
  const terminalDone = job.status === 'concluido';
  const failed = job.status === 'falhou' || job.status === 'interrompido';
  const running = !terminalDone && !failed;
  useTicker(running);

  const current = stageIndex(job.status);
  const currentEntry = useMemo(() => {
    const history = job.stageHistory || [];
    return history.length ? history[history.length - 1] : null;
  }, [job.stageHistory]);


  // Concluído: colapsa em pill Done (padrão da spec) — mas o pai normalmente
  // troca pelo player; aqui ainda mostramos o pill para confirmação visual.
  if (terminalDone) {
    return (
      <div className="flex items-center gap-2.5 animate-fade-in">
        <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-mint-400/15 border border-mint-400/30 text-mint-300 text-xs font-semibold shadow-[0_0_16px_rgb(118_228_189/0.2)]">
          <Check size={13} strokeWidth={3} /> Prévia pronta
        </span>
        {currentEntry ? <span className="text-[11px] text-zinc-500">render verificado e exportado</span> : null}
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Linha de status: etapa atual + detalhe + tempo decorrido */}
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          {failed ? (
            <XCircle size={14} className="text-danger-400 shrink-0" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-mint-400 animate-pulse-soft shrink-0 shadow-[0_0_8px_rgb(118_228_189/0.8)]" />
          )}
          <span className={cx('text-[13px] font-semibold truncate', failed ? 'text-danger-400' : 'text-zinc-100')}>
            {failed ? (job.status === 'interrompido' ? 'Render interrompido' : 'Falha no render') : job.stageLabel || 'Na fila'}
          </span>
          {!failed && job.stageDetail ? <span className="text-[11px] text-zinc-500 truncate hidden sm:inline">{job.stageDetail}</span> : null}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {running && currentEntry ? <span className="text-[11px] text-zinc-500 tabular-nums">{elapsed(currentEntry.at)} nesta etapa</span> : null}
          <span className={cx('text-[13px] font-bold tabular-nums font-display', failed ? 'text-danger-400' : 'text-mint-300')}>{job.progress}%</span>
        </div>
      </div>

      {/* Barra segmentada por estágios */}
      <div className="relative">
        <div className="flex h-2.5 rounded-full overflow-hidden bg-white/[0.06] border border-white/[0.05]">
          {PIPELINE_STAGES.map((stage, index) => {
            const state = index < current || terminalDone ? 'done' : index === current ? (failed ? 'failed' : 'active') : 'pending';
            return (
              <div key={stage.id} className="relative h-full border-r border-ink-950/60 last:border-r-0" style={{width: `${stage.peso}%`}} title={stage.label}>
                {state === 'done' ? <div className="absolute inset-0 bg-mint-500/70" /> : null}
                {state === 'active' ? <div className="absolute inset-0 bg-gradient-to-r from-mint-500 to-mint-300 animate-pulse-soft" /> : null}
                {state === 'failed' ? <div className="absolute inset-0 bg-danger-500/80" /> : null}
              </div>
            );
          })}
        </div>
        {/* Cabeça do fill cavalgando com o rótulo */}
        {running ? (
          <div
            className="absolute -top-7 transition-[left] duration-500 ease-out"
            style={{left: `clamp(4px, calc(${job.progress}% - 30px), calc(100% - 96px))`}}
          >
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-ink-950 bg-gradient-to-b from-mint-300 to-mint-400 px-2 py-0.5 rounded-md shadow-[0_2px_10px_rgb(118_228_189/0.5)] whitespace-nowrap">
              {job.stageLabel || 'aguarde'}
            </span>
            <span className="block w-px h-2 bg-mint-400/70 mx-auto" />
          </div>
        ) : null}
      </div>

      {/* Micro-legendas dos estágios */}
      <div className="flex mt-2">
        {PIPELINE_STAGES.map((stage, index) => {
          const state = index < current ? 'done' : index === current ? (failed ? 'failed' : 'active') : 'pending';
          return (
            <div key={stage.id} style={{width: `${stage.peso}%`}} className="min-w-0">
              <span
                className={cx(
                  'block text-[9px] font-medium uppercase tracking-wide truncate transition-colors',
                  state === 'done' && 'text-mint-500/80',
                  state === 'active' && 'text-mint-300',
                  state === 'failed' && 'text-danger-400',
                  state === 'pending' && 'text-zinc-600'
                )}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Falha: pill de retry (padrão da spec) */}
      {failed ? (
        <div className="mt-3 flex items-start gap-3">
          <p className="flex-1 text-xs text-zinc-500 leading-relaxed">{job.error || 'Erro desconhecido.'}</p>
          {onRetry ? (
            <Button size="sm" variant="outline" icon={<RotateCcw size={13} />} onClick={onRetry}>
              Tentar de novo
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
