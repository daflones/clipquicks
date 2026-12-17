import {forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode} from 'react';
import {Loader2} from 'lucide-react';

/* ---------- util ---------- */
export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

/* ---------- Button ---------- */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'glass' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
  icon?: ReactNode;
};

const buttonVariants: Record<string, string> = {
  primary:
    'bg-gradient-to-b from-mint-300 to-mint-500 text-ink-950 font-semibold shadow-[0_2px_14px_rgb(118_228_189/0.35),inset_0_1px_0_rgb(255_255_255/0.35)] hover:brightness-110 hover:shadow-[0_4px_22px_rgb(118_228_189/0.45)] active:scale-[0.98] disabled:from-zinc-600 disabled:to-zinc-700 disabled:text-zinc-400 disabled:shadow-none',
  glass:
    'glass text-zinc-100 hover:bg-white/[0.08] hover:border-white/[0.16] active:scale-[0.98] disabled:opacity-40',
  outline:
    'border border-mint-400/40 text-mint-300 bg-mint-400/[0.06] hover:bg-mint-400/[0.14] active:scale-[0.98] disabled:opacity-40',
  ghost:
    'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] active:scale-[0.98] disabled:opacity-40',
  danger:
    'bg-danger-500/15 border border-danger-400/30 text-danger-400 hover:bg-danger-500/25 active:scale-[0.98] disabled:opacity-40'
};

const buttonSizes: Record<string, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-[15px] rounded-xl gap-2.5',
  icon: 'h-9 w-9 rounded-lg'
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {variant = 'glass', size = 'md', loading, icon, className, children, disabled, ...rest},
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center font-medium transition-all duration-150 select-none ring-interactive cursor-pointer disabled:cursor-not-allowed',
        buttonVariants[variant],
        buttonSizes[size],
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 size={size === 'sm' ? 14 : 16} className="animate-spin" /> : icon}
      {children}
    </button>
  );
});

/* ---------- Card ---------- */
export function Card({className, children, ...rest}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('glass rounded-2xl', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({title, subtitle, action}: {title: ReactNode; subtitle?: ReactNode; action?: ReactNode}) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
      <div className="min-w-0">
        <h3 className="font-display text-[15px] font-semibold text-zinc-100 tracking-tight truncate">{title}</h3>
        {subtitle ? <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ---------- Badge ---------- */
const badgeTones: Record<string, string> = {
  mint: 'bg-mint-400/12 text-mint-300 border-mint-400/25',
  violet: 'bg-violeta-500/12 text-violeta-400 border-violeta-500/25',
  zinc: 'bg-white/[0.06] text-zinc-400 border-white/[0.09]',
  gold: 'bg-ouro-400/12 text-ouro-400 border-ouro-400/25',
  danger: 'bg-danger-500/12 text-danger-400 border-danger-400/30'
};

export function Badge({tone = 'zinc', className, children}: {tone?: keyof typeof badgeTones; className?: string; children: ReactNode}) {
  return (
    <span className={cx('inline-flex items-center gap-1 h-[22px] px-2 rounded-md border text-[11px] font-medium whitespace-nowrap', badgeTones[tone], className)}>
      {children}
    </span>
  );
}

/* ---------- Tabs ---------- */
export function Tabs({
  tabs,
  active,
  onChange,
  className
}: {
  tabs: Array<{id: string; label: ReactNode; icon?: ReactNode; disabled?: boolean}>;
  active: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={cx('inline-flex items-center gap-1 p-1 rounded-xl glass', className)} role="tablist">
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={selected}
            disabled={tab.disabled}
            onClick={() => onChange(tab.id)}
            className={cx(
              'relative inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium transition-all duration-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ring-interactive',
              selected ? 'bg-white/[0.1] text-zinc-50 shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_2px_8px_rgb(0_0_0/0.3)]' : 'text-zinc-500 hover:text-zinc-200'
            )}
          >
            {tab.icon}
            {tab.label}
            {selected ? <span className="absolute inset-x-3 -bottom-[5px] h-[2px] rounded-full bg-gradient-to-r from-transparent via-mint-400 to-transparent" /> : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Progress ---------- */
export function ProgressBar({value, className, glow}: {value: number; className?: string; glow?: boolean}) {
  return (
    <div className={cx('h-1.5 rounded-full bg-white/[0.07] overflow-hidden', className)}>
      <div
        className={cx('h-full rounded-full bg-gradient-to-r from-mint-500 to-mint-300 transition-[width] duration-500 ease-out', glow && 'shadow-[0_0_12px_rgb(118_228_189/0.5)]')}
        style={{width: `${Math.min(100, Math.max(0, value))}%`}}
      />
    </div>
  );
}

/* ---------- Spinner ---------- */
export function Spinner({size = 16, className}: {size?: number; className?: string}) {
  return <Loader2 size={size} className={cx('animate-spin text-mint-400', className)} />;
}

/* ---------- Input / Select / Textarea ---------- */
export const inputClass =
  'w-full h-10 px-3.5 rounded-xl bg-white/[0.05] border border-white/[0.09] text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-all focus:border-mint-400/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-mint-400/20 disabled:opacity-40';

export function Input({className, ...rest}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputClass, className)} {...rest} />;
}

export function Textarea({className, ...rest}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(
        'w-full px-3.5 py-3 rounded-xl bg-white/[0.05] border border-white/[0.09] text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-all focus:border-mint-400/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-mint-400/20 disabled:opacity-40 resize-y min-h-[90px] leading-relaxed',
        className
      )}
      {...rest}
    />
  );
}

export function Select({className, children, ...rest}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        inputClass,
        'appearance-none cursor-pointer bg-no-repeat pr-9 [&>option]:bg-ink-850 [&>option]:text-zinc-100',
        className
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundPosition: 'right 12px center'
      }}
      {...rest}
    >
      {children}
    </select>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({icon, title, hint, action}: {icon?: ReactNode; title: string; hint?: string; action?: ReactNode}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 animate-fade-in">
      {icon ? <div className="mb-3 text-zinc-600">{icon}</div> : null}
      <p className="text-sm font-medium text-zinc-400">{title}</p>
      {hint ? <p className="text-xs text-zinc-600 mt-1 max-w-[280px] leading-relaxed">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/* ---------- Section label ---------- */
export function SectionLabel({children, className}: {children: ReactNode; className?: string}) {
  return (
    <p className={cx('text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-500', className)}>{children}</p>
  );
}
