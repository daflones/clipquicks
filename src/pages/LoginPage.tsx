import {FormEvent} from 'react';
import {ArrowRight} from 'lucide-react';
import {Button, Input} from '../ui/primitives';

export function LoginPage({mode}: {mode: 'entrar' | 'cadastro'}) {
  const signup = mode === 'cadastro';
  function submit(event: FormEvent) {
    event.preventDefault();
    window.location.hash = '#/dashboard';
  }
  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-16 overflow-hidden bg-[#07070b]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-1/2 top-[-20%] -translate-x-1/2 w-[700px] h-[500px] rounded-full bg-accent-500/[0.10] blur-[130px]" />
        <div className="absolute bottom-[-30%] right-[-10%] w-[500px] h-[500px] rounded-full bg-violet-600/[0.08] blur-[120px]" />
      </div>

      <a className="absolute top-5 left-6 flex items-center gap-2.5 text-zinc-200 font-display font-semibold" href="#/">
        <img src="/clipquick/marca/simbolo.png" alt="" className="w-8 h-8 rounded-lg" />
        <span>ClipQuick</span>
      </a>

      <div className="relative w-full max-w-[400px] rounded-2xl glass p-8 shadow-elevated animate-fade-up">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-300">{signup ? 'Cadastro' : 'Login'}</p>
        <h1 className="mt-2 font-display font-bold text-2xl text-zinc-50 leading-snug">
          {signup ? 'Crie seu estúdio.' : 'Volte ao seu estúdio.'}
        </h1>
        <p className="mt-2 text-sm text-zinc-500 leading-relaxed">
          {signup ? 'Seus projetos, referências e masters reunidos num lugar só.' : 'Entre para continuar de onde o seu vídeo parou.'}
        </p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3.5">
          {signup && (
            <label className="block">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Nome</span>
              <Input autoComplete="name" placeholder="Eduardo" />
            </label>
          )}
          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">E-mail</span>
            <Input type="email" required autoComplete="email" placeholder="voce@exemplo.com" />
          </label>
          <label className="block">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Senha</span>
            <Input type="password" required autoComplete={signup ? 'new-password' : 'current-password'} placeholder="••••••••" />
          </label>
          <Button type="submit" variant="primary" size="lg" className="w-full mt-1" icon={<ArrowRight size={14} />}>
            {signup ? 'Criar conta' : 'Entrar'}
          </Button>
        </form>
        <div className="mt-5 flex items-center justify-center gap-4 text-xs">
          {signup ? <a href="#/entrar" className="text-zinc-500 hover:text-zinc-200 transition">Já tenho conta</a> : <a href="#/cadastro" className="text-zinc-500 hover:text-zinc-200 transition">Criar conta</a>}
          <span className="w-1 h-1 rounded-full bg-zinc-700" />
          <a href="#/entrar" className="text-zinc-500 hover:text-zinc-200 transition">Recuperar senha</a>
        </div>
        <p className="mt-5 text-[10px] text-zinc-600 text-center leading-relaxed">Autenticação local de desenvolvimento.</p>
      </div>
    </div>
  );
}
