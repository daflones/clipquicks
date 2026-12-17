import {FormEvent, useEffect, useMemo, useState} from 'react';
import {ArrowLeft, ArrowRight, Check, Mic, Music, Sparkles} from 'lucide-react';
import {api, Catalog, ElevenLabsStatus, Quote} from '../lib/api';
import {Badge, Button, cx, Input, Select, Textarea} from '../ui/primitives';
import {SpotlightCard, SuggestionChips} from '../ui/extras';
import {AppShell} from '../ui/shell';

const initialCatalog: Catalog = {
  durationPresets: [
    {id: 'motion_30', seconds: 30, kind: 'motion', label: 'Motion de 30 segundos'},
    {id: 'motion_60', seconds: 60, kind: 'motion', label: 'Motion de 60 segundos'},
    {id: 'motion_120', seconds: 120, kind: 'motion', label: 'Motion de 2 minutos'},
    {id: 'motion_360', seconds: 360, kind: 'motion', label: 'Motion de 6 minutos'},
    {id: 'long_600', seconds: 600, kind: 'long-form', label: 'Vídeo de 10 minutos'},
    {id: 'long_1200', seconds: 1200, kind: 'long-form', label: 'Vídeo de 20 minutos'}
  ],
  contentModes: [{id: 'motion-from-idea', label: 'Motion do zero'}, {id: 'edit-raw', label: 'Editar vídeo bruto'}, {id: 'vlog', label: 'Vlog'}, {id: 'tutorial', label: 'Tutorial'}, {id: 'commentary', label: 'Vídeo de comentário'}],
  voiceModes: [{id: 'own', label: 'Minha própria voz', advancedPlanRequired: false}, {id: 'ai', label: 'Voz de IA', advancedPlanRequired: false}],
  elevenLabsBillingModes: [{id: 'byok', label: 'Usar minha chave ElevenLabs', upgradeRequired: false}, {id: 'platform', label: 'Usar créditos da plataforma', upgradeRequired: false}]
};

function ChoiceCard({selected, onClick, title, hint}: {selected: boolean; onClick: () => void; title: string; hint?: string}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'relative text-left rounded-xl border px-3.5 py-3 transition-all duration-200 cursor-pointer ring-interactive',
        selected
          ? 'bg-mint-400/[0.09] border-mint-400/40 shadow-[0_0_20px_rgb(118_228_189/0.08)]'
          : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.18] hover:bg-white/[0.05]'
      )}
    >
      <span className={cx('block text-[13px] font-semibold', selected ? 'text-mint-200' : 'text-zinc-300')}>{title}</span>
      {hint ? <span className="block text-[11px] text-zinc-500 mt-0.5 leading-snug">{hint}</span> : null}
      {selected ? (
        <span className="absolute top-2.5 right-2.5 flex items-center justify-center w-4.5 h-4.5 w-[18px] h-[18px] rounded-full bg-mint-400 text-ink-950">
          <Check size={11} strokeWidth={3.5} />
        </span>
      ) : null}
    </button>
  );
}

export function NewProjectPage({route}: {route: string}) {
  const params = useMemo(() => new URLSearchParams(route.split('?')[1] || ''), [route]);
  const [catalog, setCatalog] = useState(initialCatalog);
  const [eleven, setEleven] = useState<ElevenLabsStatus | null>(null);
  const [title, setTitle] = useState('');
  const [briefing, setBriefing] = useState('');
  const [contentMode, setContentMode] = useState(params.get('mode') === 'edit' ? 'edit-raw' : 'motion-from-idea');
  const [durationPreset, setDurationPreset] = useState(params.get('mode') === 'edit' ? 'long_600' : 'motion_30');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [voiceMode, setVoiceMode] = useState<'own' | 'ai'>('ai');
  const [elevenLabsBilling, setElevenLabsBilling] = useState<'byok' | 'platform'>('byok');
  const [soundtrack, setSoundtrack] = useState(true);
  const [soundEffects, setSoundEffects] = useState(true);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const quoteInput = useMemo(() => ({durationPreset, voiceMode, elevenLabsBilling, soundtrack, soundEffects}), [durationPreset, voiceMode, elevenLabsBilling, soundtrack, soundEffects]);

  useEffect(() => {
    api.catalog().then(setCatalog).catch(() => {});
    api.elevenLabsSettings().then((data) => setEleven(data.elevenlabs)).catch(() => setEleven(null));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api.quote(quoteInput).then((data) => { if (!cancelled) setQuote(data.quote); }).catch(() => { if (!cancelled) setQuote(null); });
    }, 180);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [quoteInput]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (briefing.trim().length < 12) {
      setError('Conte um pouco mais sobre a ideia — o que o vídeo vende, ensina ou conta.');
      return;
    }
    if (elevenLabsBilling === 'byok' && (voiceMode === 'ai' || soundtrack || soundEffects) && !eleven?.configured) {
      setError('Configure sua chave ElevenLabs ou escolha usar créditos da plataforma.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      const mode = contentMode === 'motion-from-idea' ? 'criar-do-zero' : 'editar-meus-videos';
      const finalTitle = title.trim() || briefing.trim().slice(0, 60);
      const {project} = await api.createProject({title: finalTitle, briefing, contentMode, mode, durationPreset, aspectRatio, voiceMode, elevenLabsBilling, soundtrack, soundEffects});
      window.location.hash = `#/editor/${project.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar o projeto.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <AppShell
      route="/novo"
      topbar={
        <>
          <a href="#/dashboard" className="flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-all">
            <ArrowLeft size={16} />
          </a>
          <h1 className="font-display font-semibold text-[15px] text-zinc-100">Novo vídeo</h1>
          <div className="flex-1" />
          <Badge tone="zinc">roteiro → narração → produção</Badge>
        </>
      }
    >
      <form onSubmit={submit} className="p-6 max-w-[1100px] grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="flex flex-col gap-5">
          {/* 01 — ideia */}
          <SpotlightCard className="p-6 animate-fade-up">
            <div className="flex items-center gap-3 mb-4">
              <span className="font-display font-bold text-2xl text-mint-400/25">01</span>
              <div>
                <h2 className="font-display font-semibold text-lg text-zinc-100">Conte a ideia</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Uma frase basta para começar — o diretor pergunta o resto no estúdio.</p>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} placeholder="Título (opcional — nasce do briefing se vazio)" />
              <Textarea
                value={briefing}
                onChange={(event) => setBriefing(event.target.value)}
                rows={5}
                maxLength={8000}
                placeholder="Ex.: anúncio de 15s para o lançamento do meu fone bluetooth — público jovem que corre de manhã, tom energético mas premium, quero destacar a bateria de 40h"
              />
              {!briefing ? (
                <SuggestionChips
                  suggestions={[
                    'anúncio de produto com minha voz clonada',
                    'reel educativo de 30s com referência de estilo',
                    'vídeo de vendas para meu serviço'
                  ]}
                  onPick={(chip) => setBriefing(chip)}
                />
              ) : null}
            </div>
          </SpotlightCard>

          {/* 02 — formato */}
          <SpotlightCard className="p-6 animate-fade-up" spotlightColor="rgb(139 92 246 / 0.06)">
            <div className="flex items-center gap-3 mb-4">
              <span className="font-display font-bold text-2xl text-violeta-400/25">02</span>
              <div>
                <h2 className="font-display font-semibold text-lg text-zinc-100">Formato e duração</h2>
                <p className="text-xs text-zinc-500 mt-0.5">O motion completo nasce em qualquer duração — o tempo da fala continua ditando os cortes.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
              {catalog.durationPresets.slice(0, 6).map((item) => (
                <ChoiceCard key={item.id} selected={durationPreset === item.id} onClick={() => setDurationPreset(item.id)} title={item.label.replace('Motion de ', '').replace('Vídeo de ', '')} hint={item.kind === 'long-form' ? 'edição longa' : 'motion'} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Proporção</span>
                <Select value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value)}>
                  <option value="9:16">9:16 · Reels/Shorts</option>
                  <option value="16:9">16:9 · YouTube</option>
                  <option value="1:1">1:1 · Feed</option>
                  <option value="4:5">4:5 · Feed vertical</option>
                </Select>
              </label>
              <label className="block">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Tipo de conteúdo</span>
                <Select value={contentMode} onChange={(event) => setContentMode(event.target.value)}>
                  {catalog.contentModes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </Select>
              </label>
            </div>
          </SpotlightCard>

          {/* 03 — voz e som */}
          <SpotlightCard className="p-6 animate-fade-up">
            <div className="flex items-center gap-3 mb-4">
              <span className="font-display font-bold text-2xl text-mint-400/25">03</span>
              <div>
                <h2 className="font-display font-semibold text-lg text-zinc-100">Voz e som</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Você escolhe as vozes com preview dentro do estúdio — depois do roteiro.</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2 mb-4">
              <ChoiceCard
                selected={voiceMode === 'ai'}
                onClick={() => setVoiceMode('ai')}
                title="Voz de IA"
                hint="Sua voz clonada ou profissionais da biblioteca — com preview antes de gerar."
              />
              <ChoiceCard
                selected={voiceMode === 'own'}
                onClick={() => setVoiceMode('own')}
                title="Vou narrar eu mesmo"
                hint="O guia de leitura dirige sua gravação: tom, pausas e ênfases por fala."
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                {label: 'trilha instrumental', checked: soundtrack, set: setSoundtrack, icon: Music},
                {label: 'efeitos sonoros nas deixas', checked: soundEffects, set: setSoundEffects, icon: Sparkles}
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => option.set(!option.checked)}
                  className={cx(
                    'inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border text-[13px] font-medium transition-all cursor-pointer',
                    option.checked ? 'bg-mint-400/[0.09] border-mint-400/35 text-mint-200' : 'bg-white/[0.03] border-white/[0.08] text-zinc-500 hover:text-zinc-300'
                  )}
                >
                  <option.icon size={14} />
                  {option.label}
                  <span className={cx('w-7 h-4 rounded-full relative transition-colors', option.checked ? 'bg-mint-400/50' : 'bg-white/[0.1]')}>
                    <span className={cx('absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all duration-200', option.checked ? 'left-[14px]' : 'left-0.5')} />
                  </span>
                </button>
              ))}
            </div>
          </SpotlightCard>
        </div>

        {/* estimativa */}
        <div className="glass-strong rounded-2xl p-5 lg:sticky lg:top-20 animate-fade-up">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-zinc-500">Estimativa transparente</p>
          <div className="mt-2 font-display font-bold text-3xl text-zinc-50">{quote ? `${quote.credits} créditos` : '…'}</div>
          {quote ? (
            <>
              <p className="text-[13px] text-zinc-400 mt-1">valor de venda estimado: R$ {quote.saleBrl.toFixed(2).replace('.', ',')}</p>
              <div className="mt-4 flex flex-col gap-2">
                {quote.items.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">{item.label}</span>
                    <span className={cx('font-semibold tabular-nums', item.waivedByByok ? 'text-mint-300' : 'text-zinc-300')}>{item.waivedByByok ? 'na sua conta' : `US$ ${item.billedCostUsd.toFixed(3)}`}</span>
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {error ? <p className="mt-4 text-xs text-danger-400 leading-relaxed bg-danger-500/10 border border-danger-400/25 rounded-xl px-3 py-2.5">{error}</p> : null}
          <div className="mt-5">
            <Button type="submit" variant="primary" size="lg" loading={creating} icon={<ArrowRight size={16} />} className="w-full">
              {creating ? 'Criando projeto…' : 'Criar projeto'}
            </Button>
          </div>
          <p className="mt-3 text-[10.5px] text-zinc-600 leading-relaxed">Nenhuma API paga é chamada sem confirmação. A cotação é conciliada com o uso real.</p>
        </div>
      </form>
    </AppShell>
  );
}
