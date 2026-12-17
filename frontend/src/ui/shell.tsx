import type {ReactNode} from 'react';
import {Clapperboard, LayoutDashboard, Plus, Settings, Sparkles} from 'lucide-react';
import {cx} from './primitives';

function NavItem({href, icon, label, active}: {href: string; icon: ReactNode; label: string; active?: boolean}) {
  return (
    <a
      href={href}
      className={cx(
        'group relative flex flex-col items-center gap-1.5 w-14 py-2.5 rounded-xl transition-all duration-200 ring-interactive',
        active ? 'text-mint-300 bg-mint-400/[0.1]' : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05]'
      )}
    >
      {icon}
      <span className="text-[9px] font-semibold uppercase tracking-wider">{label}</span>
      {active ? (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[9px] w-[3px] h-6 rounded-full bg-mint-400 shadow-[0_0_10px_rgb(118_228_189/0.7)]" />
      ) : null}
    </a>
  );
}

export function AppShell({children, route, topbar}: {children: ReactNode; route: string; topbar?: ReactNode}) {
  const inEditor = route.startsWith('/editor');
  return (
    <div className="h-full flex">
      {/* Sidebar flutuante de vidro */}
      <nav className="fixed left-4 top-1/2 -translate-y-1/2 z-40 glass-strong rounded-2xl p-2 flex flex-col items-center gap-1 animate-fade-in">
        <a href="#/" className="flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-mint-400 to-mint-600 text-ink-950 mb-2 shadow-[0_4px_16px_rgb(118_228_189/0.4)] hover:scale-105 transition-transform" title="ClipQuick">
          <Clapperboard size={20} strokeWidth={2.4} />
        </a>
        <NavItem href="#/dashboard" icon={<LayoutDashboard size={19} />} label="Painel" active={route.startsWith('/dashboard')} />
        <NavItem href="#/novo" icon={<Plus size={19} />} label="Novo" active={route.startsWith('/novo')} />
        <NavItem href={inEditor ? route : '#/dashboard'} icon={<Sparkles size={19} />} label="Estúdio" active={inEditor} />
        <div className="w-8 h-px bg-white/[0.08] my-1.5" />
        <NavItem href="#/configuracoes" icon={<Settings size={19} />} label="Ajustes" active={route.startsWith('/configuracoes')} />
      </nav>

      <div className="flex-1 min-w-0 flex flex-col pl-24">
        {topbar ? (
          <header className="sticky top-0 z-30 glass-strong border-x-0 border-t-0 rounded-none px-6 h-14 flex items-center gap-4">
            {topbar}
          </header>
        ) : null}
        <main className="flex-1 min-h-0">{children}</main>
      </div>
    </div>
  );
}

export function Logo({compact}: {compact?: boolean}) {
  return (
    <a href="#/" className="inline-flex items-center gap-2.5 group">
      <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-mint-400 to-mint-600 text-ink-950 shadow-[0_3px_12px_rgb(118_228_189/0.35)] group-hover:scale-105 transition-transform">
        <Clapperboard size={16} strokeWidth={2.4} />
      </span>
      {!compact ? <span className="font-display font-bold text-[17px] tracking-tight text-zinc-50">ClipQuick</span> : null}
    </a>
  );
}
