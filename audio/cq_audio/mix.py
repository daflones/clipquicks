"""Montagem e verificação do pacote sonoro.

Entrada: pasta do job com palavras.json, plano_de_deixas.json (opcional),
sessao/voz_master.wav e originais/*. Saída: pasta pacote/ com stems,
premaster, prévia normalizada, legendas, manifesto e relatório de qualidade.
Não acessa rede.
"""
from pathlib import Path
import math, json
import numpy as np
from .util import (R, SAMPLES_PER_FRAME, read, write, info, sha, put, get, db,
                   peak, rms, gain, sstep, taper, norm, loud, word_gate,
                   onset_sample, loudest_sample)

DEFAULTS = {
    'music_below_voice_db': 16.0,
    'tail_seconds': 0.6,
    'voice_gain_db': -4.0,
    'sfx_gain_db': -11.0,
}


def _resolve_source(base, name):
    for ext in ('.wav', '.mp3', '.m4a', '.ogg', '.flac'):
        p = Path(base) / f'{name}{ext}'
        if p.exists():
            return p
    return None


def voice_timeline(job_dir, film_samples):
    """Narração no relógio do filme (mono 48k, ganho de segurança)."""
    job = Path(job_dir)
    src = _resolve_source(job / 'sessao', 'voz_master')
    if not src:
        raise FileNotFoundError('sessao/voz_master.wav ausente — produza a narração antes da mix.')
    v = read(src, 1)
    overflow = len(v) - film_samples
    if overflow > 0:
        # A narração estourar o filme é falha de planejamento — mas derrubar o
        # pacote inteiro esconde o problema. Corta com fade curto e registra
        # aviso explícito no relatório de qualidade.
        fade = min(int(0.25 * R), len(v) // 4)
        v = v[:film_samples].copy()
        if fade > 0 and len(v) > fade:
            ramp = np.linspace(1.0, 0.0, fade)[:, None]
            v[-fade:] *= ramp
        print(f'AVISO: narração excedeu o filme em {overflow / R:.2f}s — cortada com fade de {fade / R:.2f}s.')
    vog = min(DEFAULTS['voice_gain_db'] - 20 * math.log10(max(peak(v), 1e-10)),
              -19 - 20 * math.log10(max(rms(v), 1e-10)))
    voice = np.pad(v * db(vog), ((0, max(0, film_samples - len(v))), (0, 0)))
    return voice, vog


def music_bed(job_dir, words, voice, plan):
    """Cama instrumental medida contra a voz dentro do gate de fala."""
    n = len(voice)
    bed_path = _resolve_source(Path(job_dir) / 'originais', 'musica')
    if not bed_path:
        return np.zeros((n, 2)), {'origin': 'sem trilha', 'gain_db': None}
    bed = read(bed_path)
    bed = bed[:n] if len(bed) >= n else np.pad(bed, ((0, n - len(bed)), (0, 0)))
    t = np.arange(n) / R
    room = float((plan.get('music') or {}).get('below_voice_db', DEFAULTS['music_below_voice_db']))
    gate = word_gate(words, n)
    ref = rms(bed[gate]) if gate.any() else rms(bed)
    if ref < 1e-6:
        return np.zeros((n, 2)), {'origin': bed_path.name, 'gain_db': None, 'warning': 'trilha sem sinal mensurável'}
    g = db(-room) * rms(voice[gate]) / ref if gate.any() else db(-room)
    g = min(g, db(-9) / max(peak(bed), 1e-12))
    automation = np.ones(n)
    for dip in (plan.get('music') or {}).get('dips', []):
        w = int(dip.get('word_index', 0))
        if not (0 <= w < len(words)):
            continue
        center = words[w]['start']
        amount = db(float(dip.get('to_db', -6)))
        width = max(0.4, float(dip.get('width_s', 1.2)))
        automation *= 1 - (1 - amount) * sstep(t, center - width / 2, center) * (1 - sstep(t, center, center + width / 2))
    last_word_end = words[-1]['end'] if words else n / R
    fade = 1 - sstep(t, max(last_word_end + 0.1, n / R - 2.0), n / R - 0.05)
    bed = bed * (automation * fade * sstep(t, 0, 0.08))[:, None] * g
    return bed, {'origin': bed_path.name, 'gain_db': round(20 * math.log10(g), 2),
                 'below_voice_db': room, 'dips': len((plan.get('music') or {}).get('dips', []))}


def sfx_timeline(job_dir, words, plan, n):
    """Efeitos posicionados pelo contato real na palavra-âncora."""
    job = Path(job_dir)
    fx = np.zeros((n, 2))
    events = []
    for cue in plan.get('cues', []):
        sfx_id = cue.get('sfx')
        if not sfx_id:
            continue
        src = _resolve_source(job / 'originais', sfx_id) or _resolve_source(job / 'som' / 'efeitos', sfx_id)
        if not src:
            events.append({'id': cue.get('id'), 'sfx': sfx_id, 'error': 'arquivo não encontrado'})
            continue
        sig = read(src)
        w = cue.get('script_word_index')
        if w is None or not (0 <= int(w) < len(words)):
            events.append({'id': cue.get('id'), 'sfx': sfx_id, 'error': 'âncora fora da tabela de palavras'})
            continue
        contact = onset_sample(sig)
        anchor = words[int(w)]
        a = anchor['sample_in'] + int(round(float(cue.get('contact_offset_ms', 0)) * R / 1000)) - contact
        a = max(0, a)
        if a + len(sig) > n:
            events.append({'id': cue.get('id'), 'sfx': sfx_id, 'error': 'cauda excede o filme'})
            continue
        amp = db(float(cue.get('gain_db', DEFAULTS['sfx_gain_db'])))
        fx[a:a + len(sig)] += sig * amp
        events.append({
            'id': cue.get('id'), 'sfx': sfx_id, 'anchor': cue.get('anchor'),
            'start_sample': a, 'contact_on_timeline': a + contact,
            'contact_frame': (a + contact) // SAMPLES_PER_FRAME,
            'source_sha256': sha(src), 'gain_db': float(cue.get('gain_db', DEFAULTS['sfx_gain_db'])),
        })
    return fx, events


def _stamp(ms, mark=','):
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}{mark}{ms % 1000:03}'


def subtitles(words, plan, film_seconds):
    groups = plan.get('subtitles') or []
    if not groups:
        cur, auto = [], []
        for w in words:
            cur.append(w)
            joined = ' '.join(x['text'] for x in cur)
            if len(cur) >= 6 or (cur[-1]['end'] - cur[0]['start']) > 3.0 or len(joined) > 46 or cur[-1]['text'].endswith(('.', '!', '?', '…')):
                auto.append({'first': cur[0]['index'], 'last': cur[-1]['index'], 'text': joined})
                cur = []
        if cur:
            auto.append({'first': cur[0]['index'], 'last': cur[-1]['index'], 'text': ' '.join(x['text'] for x in cur)})
        groups = auto
    caps = []
    for g in groups:
        a, b = int(g['first']), int(g['last'])
        if not (0 <= a < len(words) and 0 <= b < len(words)):
            continue
        start_ms = math.floor(words[a]['start'] * 1000)
        end_limit = math.floor(words[b + 1]['start'] * 1000) if b + 1 < len(words) else round(film_seconds * 1000)
        end_ms = min(round(words[b]['end'] * 1000) + 90, end_limit)
        if end_ms > start_ms:
            caps.append((start_ms, end_ms, g['text']))
    return caps


def mix_package(job_dir, film_seconds=None):
    job = Path(job_dir)
    palavras = get(job / 'palavras.json')
    words = palavras['words']
    plan = get(job / 'plano_de_deixas.json') if (job / 'plano_de_deixas.json').exists() else {'cues': [], 'scenes': [], 'music': {}}
    if not words:
        raise ValueError('palavras.json sem palavras.')
    film_seconds = film_seconds or max(words[-1]['end'] + DEFAULTS['tail_seconds'], 1.0)
    n = round(float(film_seconds) * R)

    voice, vog = voice_timeline(job, n)
    bed, bed_meta = music_bed(job, words, voice, plan)
    fx, events = sfx_timeline(job, words, plan, n)
    pre = voice + bed + fx

    dst = job / 'pacote'
    dst.mkdir(exist_ok=True)
    write(dst / 'narracao_timeline.wav', voice)
    write(dst / 'musica_bed.wav', bed)
    write(dst / 'efeitos_timeline.wav', fx)
    write(dst / 'premaster.wav', pre)
    met = norm(pre, dst / 'preview_mix.wav', -15)

    stereo = read(dst / 'preview_mix.wav')
    delta = 20 * math.log10(max(rms(stereo.mean(axis=1)), 1e-12) / max(rms(stereo), 1e-12))

    t_grid = np.arange(n) / R
    pauses = [{'after_word': i, 'ms': round((b['start'] - a['end']) * 1000)}
              for i, (a, b) in enumerate(zip(words, words[1:])) if b['start'] - a['end'] > 0.13]

    caps = subtitles(words, plan, n / R)
    for ext, mark in (('.srt', ','), ('.vtt', '.')):
        head = 'WEBVTT\n\n' if ext == '.vtt' else ''
        body = ''.join(f'{i}\n{_stamp(a, mark)} --> {_stamp(b, mark)}\n{t}\n\n' for i, (a, b, t) in enumerate(caps, 1))
        (dst / f'legendas{ext}').write_text(head + body, encoding='utf-8')

    scenes = []
    for i, s in enumerate(plan.get('scenes', [])):
        first, last = s.get('first'), s.get('last')
        if first is None or last is None or not (0 <= first < len(words)):
            continue
        end_w = min(last, len(words) - 1)
        scenes.append({**s, 'frame_in': words[first]['frame_in'],
                       'frame_out_exclusive': words[end_w]['frame_out'],
                       'start': words[first]['start'], 'end': words[end_w]['end']})

    put(dst / 'timeline.json', {
        'fps': 30, 'sample_rate': R, 'film_seconds': n / R, 'film_samples': n,
        'film_frames': n // SAMPLES_PER_FRAME,
        'first_word': words[0]['start'], 'last_word': words[-1]['end'],
        'word_source': palavras.get('source'), 'scenes': scenes, 'pauses': pauses,
    })
    put(dst / 'scene_cues.json', [
        {**c, 'sample': words[c['script_word_index']]['sample_in'] if isinstance(c.get('script_word_index'), int) and 0 <= c['script_word_index'] < len(words) else None,
         'frame': words[c['script_word_index']]['frame_in'] if isinstance(c.get('script_word_index'), int) and 0 <= c['script_word_index'] < len(words) else None}
        for c in plan.get('cues', [])
    ])
    put(dst / 'sfx.json', events)
    put(dst / 'niveis.json', {
        'preview': met, 'mono_fold_rms_delta_db': round(delta, 2),
        'voice_gain_db': round(vog, 2), 'music': bed_meta,
    })
    put(dst / 'palavras.json', palavras)
    if palavras.get('canonical_tokens'):
        put(dst / 'plano_de_deixas.json', plan)

    manifest = []
    for f in sorted(dst.rglob('*')):
        if f.suffix not in ('.wav', '.mp3'):
            continue
        manifest.append({'file': f.relative_to(dst).as_posix(), 'sha256': sha(f), 'stream': info(f)['streams'][0]})
    put(dst / 'audio_manifest.json', manifest)

    lex = palavras.get('lexical') or {}
    (dst / 'quality_report.md').write_text(
        f"# Conferência de áudio\n\n"
        f"Duração do filme: {n / R:.3f} s · {n // SAMPLES_PER_FRAME} quadros @30 fps · {len(words)} palavras ({palavras.get('source')}).\n"
        f"Prévia: {met['i']:.2f} LUFS-I · {met['tp']:.2f} dBTP · soma mono {delta:.2f} dB.\n"
        f"Voz: ganho {vog:.2f} dB. Trilha: {bed_meta.get('origin')} ({bed_meta.get('gain_db')} dB, {bed_meta.get('below_voice_db')} dB abaixo da voz).\n"
        f"Efeitos: {sum(1 for e in events if 'error' not in e)} posicionados, {sum(1 for e in events if 'error' in e)} com pendência.\n"
        + (f"Cobertura lexical: {lex.get('coverage', 0) * 100:.1f}% ({lex.get('note') or 'roteiro conferido'}).\n" if lex else '')
        + "A escuta crítica humana de dicção, tom e inteligibilidade ainda está pendente.\n",
        encoding='utf-8',
    )
    return {'pacote': str(dst), 'preview': met, 'mono_delta_db': round(delta, 2), 'events': events}
