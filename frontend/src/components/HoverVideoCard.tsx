import {useRef, useState, type ReactNode} from 'react';
import {Play} from 'lucide-react';
import {cx} from '../ui/primitives';

/* Hover toca muted, sai pausa; clique abre/controle com som (ref: HoverPlayCard).
   Usado nos cards de referências e projetos com render pronto. */
export function HoverVideoCard({
  src,
  poster,
  duration,
  overlay,
  className,
  onOpen
}: {
  src?: string | null;
  poster?: string | null;
  duration?: number | null;
  overlay?: ReactNode;
  className?: string;
  onOpen?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovering, setHovering] = useState(false);

  const canPlay = Boolean(src);

  return (
    <div
      className={cx('relative overflow-hidden rounded-xl bg-ink-800 border border-white/[0.07] group/media cursor-pointer', className)}
      onMouseEnter={() => {
        setHovering(true);
        if (videoRef.current && canPlay) {
          videoRef.current.muted = true;
          videoRef.current.play().catch(() => {});
        }
      }}
      onMouseLeave={() => {
        setHovering(false);
        if (videoRef.current && canPlay) {
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
        }
      }}
      onClick={onOpen}
    >
      {canPlay ? (
        <video ref={videoRef} src={src || undefined} poster={poster || undefined} muted loop playsInline preload="metadata" className="w-full h-full object-cover" />
      ) : poster ? (
        <img src={poster} alt="" className="w-full h-full object-cover" loading="lazy" />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-ink-700 to-ink-800" />
      )}

      {/* Play affordance central quando não está tocando */}
      {canPlay && !hovering ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity">
          <span className="flex items-center justify-center w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm border border-white/20 text-white">
            <Play size={15} className="ml-0.5" />
          </span>
        </div>
      ) : null}

      {duration ? (
        <span className="absolute bottom-1.5 right-1.5 text-[10px] font-semibold tabular-nums text-white bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded-md">
          {Math.floor(duration / 60)}:{String(Math.round(duration % 60)).padStart(2, '0')}
        </span>
      ) : null}

      {overlay ? <div className="absolute inset-x-0 bottom-0">{overlay}</div> : null}
    </div>
  );
}
