import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Check, Loader2, Mic, Pause, Play, Search, Sparkles} from 'lucide-react';
import {api, mediaUrl, type LibraryVoice} from '../lib/api';
import {cx, Input, Tabs} from '../ui/primitives';

type AccountVoice = {id: string; name: string; category?: string; labels?: Record<string, string>; previewUrl?: string | null};

type VoiceEntry = {
  id: string;
  name: string;
  hint: string;
  category: string;
  previewUrl: string | null;
  account: boolean;
};

/* Barras animadas enquanto o preview toca (estado de voz — ref: voice-states) */
function PlayingBars() {
  return (
    <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden>
      {[0, 1, 2, 3].map((bar) => (
        <span
          key={bar}
          className="w-[2.5px] rounded-full bg-mint-300 animate-pulse-soft"
          style={{height: `${[10, 14, 7, 12][bar]}px`, animationDelay: `${bar * 0.15}s`, animationDuration: '0.9s'}}
        />
      ))}
    </span>
  );
}

function VoiceRow({
  voice,
  selected,
  playing,
  loadingPreview,
  onPreview,
  onSelect
}: {
  voice: VoiceEntry;
  selected: boolean;
  playing: boolean;
  loadingPreview: boolean;
  onPreview: (voice: VoiceEntry) => void;
  onSelect: (voice: VoiceEntry) => void;
}) {
  return (
    <div
      className={cx(
        'group flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer',
        selected ? 'bg-mint-400/[0.09] border-mint-400/35 shadow-[0_0_18px_rgb(118_228_189/0.1)]' : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.12]'
      )}
      onClick={() => onSelect(voice)}
      role="option"
      aria-selected={selected}
    >
      <button
        type="button"
        aria-label={playing ? `Pausar amostra de ${voice.name}` : `Ouvir amostra de ${voice.name}`}
        className={cx(
          'shrink-0 flex items-center justify-center w-9 h-9 rounded-full transition-all duration-200 cursor-pointer ring-interactive',
          playing
            ? 'bg-mint-400 text-ink-950 shadow-[0_0_16px_rgb(118_228_189/0.5)]'
            : 'bg-white/[0.07] text-zinc-300 hover:bg-mint-400/20 hover:text-mint-300 border border-white/[0.08]'
        )}
        onClick={(event) => {
          event.stopPropagation();
          onPreview(voice);
        }}
      >
        {loadingPreview ? <Loader2 size={15} className="animate-spin" /> : playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={cx('text-[13px] font-semibold truncate', selected ? 'text-mint-200' : 'text-zinc-200')}>{voice.name}</span>
          {playing ? <PlayingBars /> : null}
        </div>
        <span className="block text-[11px] text-zinc-500 truncate">{voice.hint}</span>
      </div>

      <span className="hidden sm:inline-flex shrink-0 text-[10px] font-medium uppercase tracking-wide text-zinc-500 bg-white/[0.05] border border-white/[0.07] rounded-md px-1.5 py-0.5">
        {voice.category}
      </span>

      <span
        className={cx(
          'shrink-0 flex items-center justify-center w-5 h-5 rounded-full border transition-all',
          selected ? 'bg-mint-400 border-mint-400 text-ink-950' : 'border-white/[0.15] text-transparent group-hover:border-white/[0.3]'
        )}
      >
        <Check size={12} strokeWidth={3.5} />
      </span>
    </div>
  );
}

export function VoicePicker({
  characterLabel,
  value,
  onChange
}: {
  characterLabel?: string;
  value: string | null;
  onChange: (voiceId: string, voiceName: string) => void;
}) {
  const [tab, setTab] = useState<'conta' | 'biblioteca'>('conta');
  const [accountVoices, setAccountVoices] = useState<AccountVoice[]>([]);
  const [libraryVoices, setLibraryVoices] = useState<LibraryVoice[]>([]);
  const [loadingAccount, setLoadingAccount] = useState(true);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [search, setSearch] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .elevenLabsVoices()
      .then((data) => {
        if (alive) setAccountVoices(data.voices || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => alive && setLoadingAccount(false));
    return () => {
      alive = false;
    };
  }, []);

  // Busca na biblioteca compartilhada com debounce (pt por padrão).
  useEffect(() => {
    if (tab !== 'biblioteca') return;
    setLoadingLibrary(true);
    const timer = setTimeout(() => {
      api
        .voiceLibrary({search, language: 'pt', pageSize: 24})
        .then((data) => setLibraryVoices(data.voices || []))
        .catch(() => setLibraryVoices([]))
        .finally(() => setLoadingLibrary(false));
    }, search ? 420 : 0);
    return () => clearTimeout(timer);
  }, [search, tab]);

  const stopAudio = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlayingId(null);
  }, []);

  useEffect(() => stopAudio, [stopAudio]);

  const preview = useCallback(
    async (voice: VoiceEntry) => {
      if (playingId === voice.id) {
        stopAudio();
        return;
      }
      stopAudio();
      setLoadingPreviewId(voice.id);
      try {
        // Vozes da conta passam pelo proxy com cache; as da biblioteca usam a URL pública direta.
        const url = voice.account ? mediaUrl((await api.voicePreview(voice.id)).url) : voice.previewUrl;
        if (!url) throw new Error('sem amostra');
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setPlayingId(null);
        audio.onerror = () => setPlayingId(null);
        await audio.play();
        setPlayingId(voice.id);
      } catch {
        setPlayingId(null);
      } finally {
        setLoadingPreviewId(null);
      }
    },
    [playingId, stopAudio]
  );

  const entries = useMemo<VoiceEntry[]>(() => {
    if (tab === 'conta') {
      return accountVoices.map((voice) => ({
        id: voice.id,
        name: voice.name,
        hint: [voice.labels?.accent, voice.labels?.description, voice.labels?.use_case].filter(Boolean).join(' · ') || voice.category || 'voz da sua conta',
        category: voice.category === 'premade' ? 'premade' : voice.category === 'cloned' ? 'clonada' : voice.category || 'conta',
        previewUrl: voice.previewUrl || null,
        account: true
      }));
    }
    return libraryVoices.map((voice) => ({
      id: voice.id,
      name: voice.name,
      hint: [voice.accent && `sotaque ${voice.accent}`, voice.descriptive, voice.useCase].filter(Boolean).join(' · ') || 'voz da comunidade',
      category: voice.free ? 'grátis' : 'library',
      previewUrl: voice.previewUrl,
      account: false
    }));
  }, [tab, accountVoices, libraryVoices]);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between gap-3 mb-3">
        <Tabs
          tabs={[
            {id: 'conta', label: 'Minhas vozes', icon: <Mic size={13} />},
            {id: 'biblioteca', label: 'Biblioteca', icon: <Sparkles size={13} />}
          ]}
          active={tab}
          onChange={(id) => setTab(id as 'conta' | 'biblioteca')}
        />
        {characterLabel ? <span className="text-[11px] text-zinc-500 truncate">voz de <strong className="text-zinc-300">{characterLabel}</strong></span> : null}
      </div>

      {tab === 'biblioteca' ? (
        <div className="relative mb-3">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar na biblioteca — ex.: narrador profundo, jovem, documentário…" className="pl-9" />
        </div>
      ) : null}

      <div className="max-h-[320px] overflow-y-auto pr-1 flex flex-col gap-1.5" role="listbox" aria-label="Vozes disponíveis">
        {(tab === 'conta' ? loadingAccount : loadingLibrary) ? (
          <div className="flex flex-col gap-1.5">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-[58px] rounded-xl shimmer-line" />
            ))}
          </div>
        ) : entries.length ? (
          entries.map((voice) => (
            <VoiceRow
              key={`${tab}-${voice.id}`}
              voice={voice}
              selected={value === voice.id}
              playing={playingId === voice.id}
              loadingPreview={loadingPreviewId === voice.id}
              onPreview={preview}
              onSelect={(entry) => onChange(entry.id, entry.name)}
            />
          ))
        ) : (
          <p className="text-xs text-zinc-500 text-center py-6">{error || (tab === 'conta' ? 'Nenhuma voz na conta — configure a chave ElevenLabs nos Ajustes.' : 'Nada encontrado — tente outra busca.')}</p>
        )}
      </div>

      {tab === 'biblioteca' ? (
        <p className="text-[10.5px] text-zinc-600 mt-2 leading-relaxed">
          Vozes da comunidade ElevenLabs. Ao usar uma voz da biblioteca na geração, ela é adicionada à sua conta automaticamente.
        </p>
      ) : null}
    </div>
  );
}
