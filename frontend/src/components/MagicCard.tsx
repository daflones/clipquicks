import {PropsWithChildren, PointerEvent, createElement, useRef} from 'react';

type Props = PropsWithChildren<{
  className?: string;
  as?: 'div' | 'button' | 'a';
  href?: string;
  onClick?: () => void;
  pressed?: boolean;
  ariaLabel?: string;
}>;

export function MagicCard({children, className = '', as = 'div', href, onClick, pressed, ariaLabel}: Props) {
  const ref = useRef<HTMLElement | null>(null);
  return createElement(
    as,
    {
      ref,
      href,
      'aria-label': ariaLabel,
      'aria-pressed': as === 'button' ? pressed : undefined,
      type: as === 'button' ? 'button' : undefined,
      className: `magic-card ${pressed ? 'is-pressed' : ''} ${className}`,
      onClick,
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === 'touch' || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        ref.current.style.setProperty('--x', `${event.clientX - rect.left}px`);
        ref.current.style.setProperty('--y', `${event.clientY - rect.top}px`);
      },
      onPointerLeave: () => {
        ref.current?.style.removeProperty('--x');
        ref.current?.style.removeProperty('--y');
      }
    },
    children
  );
}

export function ArrowButton({children, onClick, href, variant = 'primary', type = 'button'}: PropsWithChildren<{onClick?: () => void; href?: string; variant?: 'primary' | 'secondary' | 'tool'; type?: 'button' | 'submit'}>) {
  const className = `arrow-button ${variant}`;
  const content = <><span>{children}</span><span className="arrow" aria-hidden="true">→</span></>;
  if (href) return <a className={className} href={href}>{content}</a>;
  return <button className={className} type={type} onClick={onClick}>{content}</button>;
}
