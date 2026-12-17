import {useEffect, useRef, useState} from 'react';
import {ArrowRight, AudioWaveform, Clapperboard, Eye, FileCheck, Film, Mic, PlayCircle, Scissors, Sparkles} from 'lucide-react';
import {cx, Button} from '../ui/primitives';
import {BlurFadeText, SpotlightCard, AnimatedNumber} from '../ui/extras';
import {Logo} from '../ui/shell';

/* Palavras rotativas no hero (ref: text-rotate) */
function RotatingWord({words, className}: {words: string[]; className?: string}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % words.length), 2400);
    return () => clearInterval(timer);
  }, [words.length]);
  return (
    <span className={cx('relative inline-block overflow-hidden align-bottom', className)}>
      <span key={index} className="inline-block animate-[rotate-word_0.5s_cubic-bezier(0.22,1,0.36,1)_both] text-gradient-mint">
        {words[index]}
      </span>
      <style>{`@keyframes rotate-word{from{opacity:0;transform:translateY(70%) rotateX(-40deg)}to{opacity:1;transform:translateY(0) rotateX(0)}}`}</style>
    </span>
  );
}

/* Navbar flutuante que afina no scroll (ref: apple-navbar codexrui) */
function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <header className="fixed top-4 inset-x-0 z-50 flex justify-center px-4">
      <nav
        className={cx(
          'glass-strong rounded-2xl flex items-center gap-1 transition-all duration-500 ease-out',
          scrolled ? 'py-1.5 px-3 shadow-[0_12px_40px_rgb(0_0_0/0.55)]' : 'py-2.5 px-4'
        )}
      >
        <Logo />
        <div className="hidden md:flex items-center gap-1 ml-8">
          {[
            ['#como-funciona', 'Como funciona'],
            ['#recursos', 'Recursos'],
            ['#vozes', 'Vozes']
          ].map(([href, label]) => (
            <a key={href} href={href} className="px-3 py-1.5 rounded-lg text-[13px] font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-all">
              {label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-6">
          <a href="#/entrar" className="hidden sm:inline-flex px-3 py-1.5 text-[13px] font-medium text-zinc-400 hover:text-zinc-100 transition-colors">
            Entrar
          </a>
          <Button variant="primary" size="sm" onClick={() => (window.location.hash = '#/novo')}>
            Começar grátis
          </Button>
        </div>
      </nav>
    </header>
  );
}

/* Mockup do editor em vidro — a peça central do hero */
function EditorMockup() {
  const scenes = [
    {label: 'gancho', width: 18, color: 'bg-mint-400/80'},
    {label: 'desejo', width: 22, color: 'bg-violeta-400/80'},
    {label: 'demo', width: 24, color: 'bg-mint-500/80'},
    {label: 'energia', width: 18, color: 'bg-violeta-500/80'},
    {label: 'ação', width: 18, color: 'bg-ouro-400/80'}
  ];
  return (
    <div className="relative glass-strong rounded-2xl p-4 shadow-[0_30px_80px_rgb(0_0_0/0.6)] animate-fade-up" style={{animationDelay: '400ms'}}>
      <div className="flex items-center gap-1.5 mb-3">
        <span className="w-2.5 h-2.5 rounded-full bg-white/[0.1]" />
        <span className="w-2.5 h-2.5 rounded-full bg-white/[0.1]" />
        <span className="w-2.5 h-2.5 rounded-full bg-mint-400/60" />
        <span className="ml-2 text-[10px] text-zinc-500 font-medium tracking-wide">estúdio — lancamento-sneakers.clipquick</span>
      </div>
      <div className="grid grid-cols-[1fr_180px] gap-3">
        <div className="rounded-xl overflow-hidden bg-ink-800 border border-white/[0.06] aspect-[16/10] relative">
          <div className="absolute inset-0 bg-gradient-to-br from-violeta-500/20 via-transparent to-mint-400/15" />
          <div className="absolute inset-0 flex items-center justify-center">
            <PlayCircle size={40} className="text-white/70" strokeWidth={1.4} />
          </div>
          <div className="absolute bottom-2 left-2 right-2">
            <div className="text-[9px] text-zinc-400 mb-1 font-medium">"…o sneaker que virou assunto no bairro inteiro"</div>
            <div className="h-1 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-[38%] bg-gradient-to-r from-mint-500 to-mint-300 rounded-full" />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {['Direção criativa', 'Narração medida', 'Crítica do diretor'].map((label, i) => (
            <div key={label} className="flex-1 rounded-lg bg-white/[0.04] border border-white/[0.07] p-2 animate-fade-in" style={{animationDelay: `${600 + i * 150}ms`}}>
              <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-semibold">{label}</div>
              <div className="mt-1 h-1.5 rounded-full shimmer-line" style={{width: `${85 - i * 18}%`}} />
              <div className="mt-1 h-1.5 rounded-full shimmer-line opacity-60" style={{width: `${55 - i * 10}%`}} />
            </div>
          ))}
        </div>
      </div>
      {/* Timeline */}
      <div className="mt-3 rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
        <div className="flex gap-1 h-7">
          {scenes.map((scene) => (
            <div key={scene.label} className={cx('rounded-md relative overflow-hidden', scene.color)} style={{width: `${scene.width}%`, opacity: 0.85}}>
              <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-ink-950/80 uppercase tracking-wide">{scene.label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-1.5 mt-1.5">
          <AudioWaveform size={11} className="text-mint-400 shrink-0" />
          <div className="flex items-end gap-[2px] h-3 flex-1">
            {Array.from({length: 60}, (_, i) => (
              <span key={i} className="flex-1 rounded-sm bg-mint-400/40" style={{height: `${20 + Math.abs(Math.sin(i * 0.7)) * 80}%`}} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  {n: 1, title: 'Descreva a ideia', text: 'Escreva o que quer vender, ensinar ou contar. A IA diretora analisa suas referências e escreve roteiro, cenas e deixas.', icon: Sparkles},
  {n: 2, title: 'O estúdio produz', text: 'Narração clonada ou profissional medida palavra a palavra, trilha com deixas sincronizadas, cortes no tempo exato da fala.', icon: Scissors},
  {n: 3, title: 'Receba verificado', text: 'O diretor assiste ao próprio render, aponta o que melhorar e entrega o MP4 com pacote de áudio, legendas e manifesto.', icon: FileCheck}
];

const FEATURES = [
  {icon: Film, title: 'Direção criativa de verdade', text: 'Não é template: a IA assiste ao seu material e decide cena a cena — o que fazer, como fazer, quais elementos usar.', span: 'md:col-span-2'},
  {icon: Mic, title: 'Narração com tempo exato', text: 'Cada palavra medida em milissegundos. Legendas e cortes sincronizados na palavra-âncora, não no chute.', span: ''},
  {icon: AudioWaveform, title: 'Sua voz clonada', text: 'Ou escolha entre centenas de vozes profissionais — com preview antes de decidir.', span: ''},
  {icon: Eye, title: 'Referências de estilo', text: 'Mostre vídeos que você admira. A IA extrai a ficha de estilo — ritmo, paleta, movimento — e aplica sem copiar.', span: ''},
  {icon: Sparkles, title: 'Crítica do diretor', text: 'Antes de você ver, a IA assiste ao render e reprova o que ficou fraco — com correções cena a cena.', span: ''},
  {icon: FileCheck, title: 'Entrega profissional', text: 'MP4 verificado, stems de áudio separados, legendas SRT/VTT, manifesto de qualidade. Padrão de estúdio.', span: 'md:col-span-2'}
];

export function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const [spotlight, setSpotlight] = useState<{x: number; y: number} | null>(null);

  return (
    <div className="min-h-full">
      <LandingNav />

      {/* HERO */}
      <section
        ref={heroRef}
        className="relative pt-36 pb-20 px-6 overflow-hidden"
        onMouseMove={(event) => {
          const rect = heroRef.current?.getBoundingClientRect();
          if (rect) setSpotlight({x: event.clientX - rect.left, y: event.clientY - rect.top});
        }}
        onMouseLeave={() => setSpotlight(null)}
      >
        {/* spotlight que segue o cursor (ref: spotlight-reveal-hero) */}
        {spotlight ? (
          <div
            className="pointer-events-none absolute inset-0"
            style={{background: `radial-gradient(500px circle at ${spotlight.x}px ${spotlight.y}px, rgb(118 228 189 / 0.055), transparent 65%)`}}
          />
        ) : null}
        {/* dot grid técnico */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1px)', backgroundSize: '26px 26px', maskImage: 'radial-gradient(ellipse 90% 65% at 50% 30%, black, transparent)'}}
        />

        <div className="relative max-w-6xl mx-auto">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1.5 mb-7 animate-fade-up">
              <span className="w-1.5 h-1.5 rounded-full bg-mint-400 animate-pulse-soft" />
              <span className="text-[12px] font-medium text-zinc-300">Estúdio de vídeo com direção de IA — roteiro, narração, edição e crítica</span>
            </div>

            <h1 className="font-display font-bold text-[42px] sm:text-[56px] leading-[1.04] tracking-tight text-zinc-50">
              <BlurFadeText text="Você descreve o vídeo." delayStep={70} />
              <br />
              <BlurFadeText text="O estúdio" delayStep={70} className="text-zinc-50" />{' '}
              <span className="inline-block animate-[blur-fade-word_0.7s_cubic-bezier(0.22,1,0.36,1)_both]" style={{animationDelay: '280ms'}}>
                <RotatingWord words={['dirige.', 'narra.', 'edita.', 'entrega.']} />
              </span>
            </h1>
            <style>{`@keyframes blur-fade-word{from{opacity:0;filter:blur(8px);transform:translateY(8px)}to{opacity:1;filter:blur(0);transform:translateY(0)}}`}</style>

            <p className="mt-6 text-[16px] sm:text-lg text-zinc-400 leading-relaxed max-w-xl animate-fade-up" style={{animationDelay: '350ms'}}>
              Uma IA diretora analisa seu material, escreve o roteiro, mede cada palavra da narração e renderiza
              com cortes, trilha e legendas — depois <strong className="text-zinc-200 font-semibold">assiste ao próprio trabalho e reprova o que ficou fraco</strong> antes
              de chegar até você.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 animate-fade-up" style={{animationDelay: '450ms'}}>
              <Button variant="primary" size="lg" icon={<ArrowRight size={17} />} onClick={() => (window.location.hash = '#/novo')}>
                Criar meu primeiro vídeo
              </Button>
              <Button variant="glass" size="lg" icon={<PlayCircle size={17} />} onClick={() => document.getElementById('como-funciona')?.scrollIntoView({behavior: 'smooth'})}>
                Ver como funciona
              </Button>
            </div>

            <div className="mt-9 flex items-center gap-6 text-[12px] text-zinc-500 animate-fade-up" style={{animationDelay: '550ms'}}>
              <span className="flex items-center gap-1.5"><Clapperboard size={13} className="text-mint-400" /> Render verificado quadro a quadro</span>
              <span className="flex items-center gap-1.5"><Mic size={13} className="text-mint-400" /> Voz clonada ou profissional</span>
            </div>
          </div>

          <div className="mt-14">
            <EditorMockup />
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="px-6 py-20">
        <div className="max-w-6xl mx-auto">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mint-400 mb-3">Como funciona</p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-zinc-50 tracking-tight max-w-xl">Três passos. Nenhum template. Nenhum vídeo genérico.</h2>
          <div className="mt-12 grid md:grid-cols-3 gap-4">
            {STEPS.map((step, index) => (
              <SpotlightCard key={step.n} className="p-6 animate-fade-up" spotlightColor="rgb(118 228 189 / 0.06)">
                <div style={{animationDelay: `${index * 120}ms`}} className="animate-fade-up">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="font-display font-bold text-4xl text-mint-400/25 tabular-nums">
                      <AnimatedNumber value={step.n} />
                    </span>
                    <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-mint-400/10 border border-mint-400/20 text-mint-300">
                      <step.icon size={18} />
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-lg text-zinc-100">{step.title}</h3>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{step.text}</p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* RECURSOS — bento grid */}
      <section id="recursos" className="px-6 py-20">
        <div className="max-w-6xl mx-auto">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mint-400 mb-3">O estúdio inteiro</p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-zinc-50 tracking-tight max-w-2xl">
            O que uma produtora faria em dias — dirigido, medido e verificado em minutos.
          </h2>
          <div className="mt-12 grid md:grid-cols-3 gap-4">
            {FEATURES.map((feature, index) => (
              <SpotlightCard key={feature.title} className={cx('p-6', feature.span)} spotlightColor={index % 2 ? 'rgb(139 92 246 / 0.07)' : 'rgb(118 228 189 / 0.06)'}>
                <div className="animate-fade-up" style={{animationDelay: `${index * 90}ms`}}>
                  <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.09] text-mint-300 mb-4">
                    <feature.icon size={18} />
                  </span>
                  <h3 className="font-display font-semibold text-[16px] text-zinc-100">{feature.title}</h3>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-md">{feature.text}</p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* VOZES / PROVA DE CAPACIDADE */}
      <section id="vozes" className="px-6 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display font-bold text-3xl sm:text-[40px] leading-tight text-zinc-50 tracking-tight">
            Sua voz. Ou qualquer uma das <span className="text-gradient-mint">centenas de vozes</span> profissionais.
          </h2>
          <p className="mt-5 text-zinc-400 text-lg leading-relaxed max-w-2xl mx-auto">
            Clone a própria voz, ouça o preview de cada voz antes de escolher e receba a narração medida palavra a palavra —
            é o tempo exato da fala que dita onde o vídeo corta, acelera e respira.
          </p>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="px-6 pb-24 pt-8">
        <div className="max-w-6xl mx-auto">
          <div className="relative glass-strong rounded-3xl px-8 py-16 text-center overflow-hidden">
            <div className="pointer-events-none absolute inset-0" style={{background: 'radial-gradient(600px circle at 50% -20%, rgb(118 228 189 / 0.1), transparent 60%)'}} />
            <h2 className="relative font-display font-bold text-3xl sm:text-4xl text-zinc-50 tracking-tight">Seu próximo vídeo começa com uma frase.</h2>
            <p className="relative mt-4 text-zinc-400 max-w-xl mx-auto">Descreva a ideia agora. Em minutos você assiste à primeira prévia — dirigida, narrada e criticada pelo estúdio.</p>
            <div className="relative mt-8 flex justify-center">
              <Button variant="primary" size="lg" icon={<ArrowRight size={17} />} onClick={() => (window.location.hash = '#/novo')}>
                Criar meu primeiro vídeo
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="px-6 pb-10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/[0.06]">
          <Logo />
          <p className="text-[12px] text-zinc-600">Estúdio de vídeo dirigido por IA — roteiro, voz, montagem e crítica.</p>
        </div>
      </footer>
    </div>
  );
}
