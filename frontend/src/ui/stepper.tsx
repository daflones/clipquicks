import type {ReactNode} from 'react';
import {Check, Lock} from 'lucide-react';
import {cx} from './primitives';

export type StepState = 'done' | 'current' | 'open' | 'locked';

export function Stepper({
  steps,
  onSelect,
  className
}: {
  steps: Array<{id: string; label: string; hint?: string; icon?: ReactNode; state: StepState}>;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={cx('flex items-center gap-1', className)}>
      {steps.map((step, index) => {
        const clickable = step.state !== 'locked' && onSelect;
        return (
          <div key={step.id} className="flex items-center gap-1 min-w-0">
            {index > 0 ? (
              <div className={cx('w-6 sm:w-9 h-px mx-0.5 transition-colors', step.state === 'locked' ? 'bg-white/[0.08]' : 'bg-mint-400/40')} />
            ) : null}
            <button
              disabled={!clickable}
              onClick={() => onSelect?.(step.id)}
              className={cx(
                'group flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 ring-interactive',
                clickable && 'cursor-pointer hover:bg-white/[0.05]',
                step.state === 'current' && 'glass-strong',
                step.state === 'locked' && 'opacity-45 cursor-not-allowed'
              )}
            >
              <span
                className={cx(
                  'flex items-center justify-center w-7 h-7 rounded-lg text-[11px] font-bold shrink-0 transition-all',
                  step.state === 'done' && 'bg-mint-400/15 text-mint-300 border border-mint-400/30',
                  step.state === 'current' && 'bg-gradient-to-br from-mint-300 to-mint-500 text-ink-950 shadow-[0_0_14px_rgb(118_228_189/0.4)]',
                  step.state === 'open' && 'bg-white/[0.07] text-zinc-400 border border-white/[0.1]',
                  step.state === 'locked' && 'bg-white/[0.04] text-zinc-600 border border-white/[0.06]'
                )}
              >
                {step.state === 'done' ? <Check size={14} strokeWidth={3} /> : step.state === 'locked' ? <Lock size={12} /> : step.icon || index + 1}
              </span>
              <span className="hidden md:block text-left min-w-0">
                <span
                  className={cx(
                    'block text-[12.5px] font-semibold leading-tight truncate',
                    step.state === 'current' ? 'text-zinc-50' : step.state === 'done' ? 'text-mint-300/90' : 'text-zinc-500'
                  )}
                >
                  {step.label}
                </span>
                {step.hint ? <span className="block text-[10px] text-zinc-600 leading-tight truncate mt-0.5">{step.hint}</span> : null}
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
