import {FormEvent, useEffect, useState} from 'react';
import {CheckCircle2, KeyRound, ShieldCheck, Trash2} from 'lucide-react';
import {api, ElevenLabsStatus} from '../lib/api';
import {Badge, Button, Card, CardHeader, Input} from '../ui/primitives';
import {AppShell} from '../ui/shell';

export function SettingsPage() {
  const [status, setStatus] = useState<ElevenLabsStatus | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [voiceCount, setVoiceCount] = useState<number | null>(null);

  useEffect(() => { api.elevenLabsSettings().then((data) => setStatus(data.elevenlabs)).catch((err) => setError(err.message)); }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(''); setMessage('Validando a chave diretamente com a ElevenLabs…');
    try {
      const result = await api.saveElevenLabsKey(apiKey);
      setStatus(result.elevenlabs); setApiKey(''); setMessage(result.message);
      const voices = await api.elevenLabsVoices();
      setVoiceCount(voices.voices.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível validar a chave.'); setMessage('');
    } finally { setSaving(false); }
  }

  async function remove() {
    if (!window.confirm('Remover a chave ElevenLabs deste editor?')) return;
    const result = await api.deleteElevenLabsKey();
    setStatus(result.elevenlabs); setVoiceCount(null); setMessage('Chave removida.');
  }

  return (
    <AppShell route="/configuracoes" topbar={<h1 className="font-display font-semibold text-[15px] text-zinc-100">Ajustes</h1>}>
      <div className="p-6 max-w-[980px] grid lg:grid-cols-[1fr_320px] gap-5 items-start">
        <Card className="animate-fade-up">
          <CardHeader
            title="ElevenLabs"
            subtitle="Narração com tempo de palavra exato, voz clonada, biblioteca de vozes, efeitos e trilhas."
            action={status?.configured ? <Badge tone="mint"><CheckCircle2 size={11} /> configurada</Badge> : <Badge tone="zinc">não configurada</Badge>}
          />
          <div className="px-5 pb-5">
            {status?.configured ? (
              <div className="mb-4 rounded-xl bg-mint-400/[0.06] border border-mint-400/20 px-4 py-3 flex items-center gap-3">
                <KeyRound size={15} className="text-mint-300 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-zinc-100">{status.masked}</p>
                  <p className="text-[11px] text-zinc-500">{status.source === 'customer' ? 'sua chave' : 'chave da plataforma'}{status.tier ? ` · plano ${status.tier}` : ''}</p>
                </div>
              </div>
            ) : null}
            <form onSubmit={save} className="flex flex-col gap-3">
              <label className="block">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Nova chave de API</span>
                <Input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} autoComplete="off" spellCheck={false} placeholder="Cole a chave aqui" required minLength={12} />
              </label>
              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" loading={saving}>{saving ? 'Validando…' : 'Validar e salvar'}</Button>
                {status?.source === 'customer' ? <Button type="button" variant="danger" icon={<Trash2 size={13} />} onClick={remove}>Remover</Button> : null}
              </div>
            </form>
            {message ? <p className="mt-3 text-xs text-mint-300 leading-relaxed">{message}{voiceCount !== null ? ` ${voiceCount} vozes acessíveis encontradas.` : ''}</p> : null}
            {error ? <p className="mt-3 text-xs text-danger-400 leading-relaxed bg-danger-500/10 border border-danger-400/25 rounded-xl px-3 py-2.5">{error}</p> : null}
          </div>
        </Card>

        <Card className="animate-fade-up">
          <CardHeader title="Segurança" subtitle="Sua chave não volta para o navegador." />
          <div className="px-5 pb-5">
            <ul className="flex flex-col gap-2.5">
              {[
                'O backend valida a chave antes de salvar.',
                'Criptografada em repouso; só descriptografada durante a chamada.',
                'Respostas mostram só os quatro últimos caracteres.',
                'Crie a chave com escopos mínimos e limite de créditos na ElevenLabs.'
              ].map((item) => (
                <li key={item} className="flex gap-2.5 text-xs text-zinc-400 leading-relaxed">
                  <ShieldCheck size={13} className="shrink-0 mt-0.5 text-mint-400" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11px] text-zinc-600 leading-relaxed">Em produção, configure <code className="text-zinc-500">CREDENTIALS_MASTER_KEY</code> num gerenciador de segredos.</p>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
