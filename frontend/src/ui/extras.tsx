import {useEffect, useRef, useState, type HTMLAttributes, type ReactNode} from 'react';
import {cx} from './primitives';

/* ---------- SpotlightCard — brilho radial seguindo o cursor (ref: spotlight-card 10k usos) ---------- */
export function SpotlightCard({className, children, spotlightColor = 'rgb(118 228 189 / 0.07)', ...rest}: HTMLAttributes<HTMLDivElement> & {spotlightColor?: string}) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{x: number; y: number} | null>(null);

  return (
    <div
      ref={ref}
      className={cx('relative glass rounded-2xl overflow-hidden', className)}
      onMouseMove={(event) => {
        const rect = ref.current?.getBoundingClientRect();
        if (rect) setPosition({x: event.clientX - rect.left, y: event.clientY - rect.top});
      }}
      onMouseLeave={() => setPosition(null)}
      {...rest}
    >
      {position ? (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{background: `radial-gradient(280px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 70%)`}}
        />
      ) : null}
      {children}
    </div>
  );
}

/* ---------- AnimatedNumber — transição de dígitos estilo odômetro (ref: number-flow) ---------- */
export function AnimatedNumber({value, suffix = '', className}: {value: number; suffix?: string; className?: string}) {
  const [display, setDisplay] = useState(value);
  const previousRef = useRef(value);

  useEffect(() => {
    const from = previousRef.current;
    const to = value;
    previousRef.current = value;
    if (from === to) return;
    const duration = 500;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className={cx('tabular-nums', className)}>
      {display}
      {suffix}
    </span>
  );
}

/* ---------- Dropzone — upload com estados animados e halo no drag (ref: halo-dropzone + animated-file-upload) ---------- */
export function Dropzone({
  onFile,
  accept,
  hint,
  compact,
  className
}: {
  onFile: (file: File) => void;
  accept?: string;
  hint?: string;
  compact?: boolean;
  className?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const counterRef = useRef(0);

  return (
    <div
      className={cx(
        'relative rounded-2xl border border-dashed transition-all duration-300 cursor-pointer text-center ring-interactive',
        compact ? 'px-4 py-5' : 'px-6 py-10',
        dragging
          ? 'border-mint-400/70 bg-mint-400/[0.07] shadow-[0_0_40px_rgb(118_228_189/0.15),inset_0_0_30px_rgb(118_228_189/0.05)] scale-[1.01]'
          : 'border-white/[0.14] bg-white/[0.02] hover:border-white/[0.25] hover:bg-white/[0.04]',
        className
      )}
      onClick={() => inputRef.current?.click()}
      onDragEnter={(event) => {
        event.preventDefault();
        counterRef.current += 1;
        setDragging(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        counterRef.current -= 1;
        if (counterRef.current <= 0) setDragging(false);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        counterRef.current = 0;
        setDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) onFile(file);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click();
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
      <div className={cx('transition-transform duration-300', dragging && 'scale-105')}>
        {compact ? (
          <p className="text-xs text-zinc-400">
            <strong className="text-mint-300 font-semibold">{dragging ? 'Solte aqui' : 'Arraste o áudio'}</strong> ou clique para escolher
          </p>
        ) : (
          <>
            <div className={cx('mx-auto mb-3 w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300', dragging ? 'bg-mint-400/20 text-mint-300' : 'bg-white/[0.06] text-zinc-400')}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 16V4m0 0 4 4m-4-4-4 4" />
                <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
            </div>
            <p className="text-sm font-medium text-zinc-300">{dragging ? 'Solte para enviar' : 'Arraste o arquivo aqui'}</p>
            <p className="text-xs text-zinc-500 mt-1">{hint || 'ou clique para escolher do computador'}</p>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- SuggestionChips — chips que entram escalonados e limpam ao escolher (ref: ai-suggestions) ---------- */
export function SuggestionChips({suggestions, onPick, className}: {suggestions: string[]; onPick: (text: string) => void; className?: string}) {
  const [picked, setPicked] = useState<string | null>(null);
  if (!suggestions.length) return null;
  return (
    <div className={cx('flex flex-wrap gap-1.5', className)}>
      {suggestions.map((suggestion, index) => (
        <button
          key={suggestion}
          className={cx(
            'h-7 px-3 rounded-full text-[11.5px] font-medium border transition-all duration-200 cursor-pointer ring-interactive animate-fade-up',
            picked === suggestion
              ? 'bg-mint-400/20 border-mint-400/40 text-mint-200'
              : 'bg-white/[0.04] border-white/[0.09] text-zinc-400 hover:text-zinc-100 hover:border-mint-400/30 hover:bg-mint-400/[0.07]'
          )}
          style={{animationDelay: `${index * 70}ms`}}
          onClick={() => {
            setPicked(suggestion);
            onPick(suggestion);
          }}
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
}

/* ---------- BlurFadeText — título que entra palavra a palavra com blur (ref: blur-fade magic-ui) ---------- */
export function BlurFadeText({text, className, delayStep = 90, as: Tag = 'span'}: {text: string; className?: string; delayStep?: number; as?: 'span' | 'h1' | 'h2' | 'p'}) {
  const words = text.split(' ');
  return (
    <Tag className={className}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block animate-[blur-fade-word_0.7s_cubic-bezier(0.22,1,0.36,1)_both] mr-[0.28em]"
          style={{animationDelay: `${index * delayStep}ms`}}
        >
          {word}
        </span>
      ))}
      <style>{`@keyframes blur-fade-word{from{opacity:0;filter:blur(8px);transform:translateY(8px)}to{opacity:1;filter:blur(0);transform:translateY(0)}}`}</style>
    </Tag>
  );
}
