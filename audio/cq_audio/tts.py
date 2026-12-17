"""Geração de narração com tempos reais e concatenação de falas."""
from pathlib import Path
import json
import numpy as np
from . import client, ledger
from .util import R, read, write, put, get, sha, tgrid, taper, peak
from .words import from_char_alignment, offset_words, build_palavras, canonical_tokens


def synthesize_lines(job_dir, lines, model_id, execute, default_voice=None):
    """Uma chamada with-timestamps por fala; concatena no relógio com pausas.

    lines: [{text, voice_id?, speaker_id?, pause_after_ms?}]
    Sem --execute: registra/verifica pedidos e devolve o plano (dry-run).
    """
    job = Path(job_dir)
    sessao = job / 'sessao'
    parts_dir = sessao / 'parts'
    parts_dir.mkdir(exist_ok=True, parents=True)
    raw = job / 'originais'
    raw.mkdir(exist_ok=True, parents=True)

    plan = []
    markers = []
    for i, line in enumerate(lines):
        text = str(line.get('text') or '').strip()
        if not text:
            continue
        voice = line.get('voice_id') or default_voice
        if not voice:
            raise ValueError(f'Fala {i + 1} sem voz definida.')
        name = f'tts-fala-{i + 1:03d}'
        filename = f'{name}.mp3'
        payload = {'voice_id': voice, 'model_id': model_id, 'text': text,
                   'voice_settings': line.get('voice_settings')}
        marker = ledger.prepare(raw, name, payload, filename)
        markers.append(marker)
        plan.append({'name': name, 'voice': voice, 'chars': len(text),
                     'status': marker.get('status'), 'digest': marker.get('digest', '')[:12]})

    if not execute:
        return {'dry_run': True, 'plan': plan,
                'note': 'Repetir com --execute para chamar o provedor e gravar os áudios.'}

    tokens = canonical_tokens(lines)
    all_words = []
    cursor = 0.0
    parts = []
    alignments = []
    for i, line in enumerate([l for l in lines if str(l.get('text') or '').strip()]):
        name = f'tts-fala-{i + 1:03d}'
        out_mp3 = raw / f'{name}.mp3'
        marker = ledger.pending_request(raw, name)
        if marker.get('status') == 'salvo' and out_mp3.exists() and sha(out_mp3) == marker.get('sha256'):
            audio_bytes = out_mp3.read_bytes()
            alignment = get(raw / f'{name}.alinhamento.json') if (raw / f'{name}.alinhamento.json').exists() else None
        else:
            result = client.tts_with_timestamps(
                line.get('voice_id') or default_voice, line['text'], model_id,
                line.get('voice_settings'))
            audio_bytes = result['audio']
            out_mp3.write_bytes(audio_bytes)
            alignment = result['alignment']
            put(raw / f'{name}.alinhamento.json', alignment)
            ledger.commit(raw, name, marker, {
                'sha256': sha(out_mp3), 'request_id': result.get('request_id'),
                'character_cost': result.get('character_cost'), 'http': 200,
            })
        part = read(out_mp3, 1)[:, 0]
        a = cursor
        parts.append((a, part))
        if alignment:
            for w in from_char_alignment(alignment):
                all_words.append(offset_words([w], a, len(all_words))[0])
        cursor = a + len(part) / R + float(line.get('pause_after_ms', 0)) / 1000
        alignments.append({'line': i, 'name': name, 'start_s': round(a, 4), 'end_s': round(cursor, 4)})

    master_len = round((cursor + 0.35) * R)
    voice = np.zeros(master_len)
    for a, part in parts:
        k = int(round(a * R))
        voice[k:k + len(part)] += part[:master_len - k] * taper(tgrid(len(part) / R), .003, .02)
    assert peak(voice) < 1.0
    write(sessao / 'voz_master.wav', voice)
    put(sessao / 'relogio.json', {'film_samples': master_len, 'film_seconds': master_len / R,
                                  'parts': alignments, 'sample_rate': R})
    palavras = build_palavras(all_words, 'elevenlabs-with-timestamps', tokens)
    put(job / 'palavras.json', palavras)
    return {'dry_run': False, 'words': len(all_words), 'seconds': master_len / R,
            'palavras': palavras.get('lexical'), 'voz_master': str(sessao / 'voz_master.wav')}


def align_uploaded_voice(job_dir, audio_path, script_text, script_lines, execute):
    """Take da voz da pessoa → forced-alignment contra o roteiro exato."""
    job = Path(job_dir)
    raw = job / 'originais'
    raw.mkdir(exist_ok=True, parents=True)
    sessao = job / 'sessao'
    sessao.mkdir(exist_ok=True, parents=True)
    payload = {'audio_sha256': sha(audio_path), 'text': script_text}
    marker = ledger.prepare(raw, 'realinhar', payload, Path(audio_path).name)
    if not execute:
        return {'dry_run': True, 'note': 'Repetir com --execute para alinhar no provedor.'}
    cached = marker.get('status') == 'salvo' and (job / 'palavras.json').exists()
    if not cached:
        result = client.forced_alignment(audio_path, script_text)
        put(raw / 'forced.json', result)
        ledger.commit(raw, 'realinhar', marker, {'http': 200})
    result = get(raw / 'forced.json')
    from .words import from_forced_alignment
    voice = read(audio_path, 1)
    write(sessao / 'voz_master.wav', voice)
    words = from_forced_alignment(result)
    palavras = build_palavras(words, 'elevenlabs-forced-alignment', canonical_tokens(script_lines))
    put(job / 'palavras.json', palavras)
    return {'realigned': True, 'words': len(words), 'palavras': palavras.get('lexical')}


def transcribe_uploaded_voice(job_dir, audio_path, script_lines, execute):
    """Take da voz da pessoa → Scribe (transcrição + palavras medidas) → palavras.json."""
    job = Path(job_dir)
    raw = job / 'originais'
    raw.mkdir(exist_ok=True, parents=True)
    sessao = job / 'sessao'
    sessao.mkdir(exist_ok=True, parents=True)
    payload = {'audio_sha256': sha(audio_path), 'model_id': 'scribe_v1'}
    marker = ledger.prepare(raw, 'transcrever', payload, Path(audio_path).name)
    if not execute:
        return {'dry_run': True, 'note': 'Repetir com --execute para transcrever no provedor.'}
    cached = marker.get('status') == 'salvo' and (raw / 'transcricao.json').exists()
    if not cached:
        result = client.speech_to_text(audio_path)
        put(raw / 'transcricao.json', result)
        ledger.commit(raw, 'transcrever', marker, {'http': 200})
    result = get(raw / 'transcricao.json')
    from .words import from_scribe_words
    voice = read(audio_path, 1)
    write(sessao / 'voz_master.wav', voice)
    words = from_scribe_words(result)
    palavras = build_palavras(words, 'elevenlabs-scribe', canonical_tokens(script_lines))
    put(job / 'palavras.json', palavras)
    return {'text': result.get('text', ''), 'words': len(words),
            'palavras': palavras.get('lexical'), 'language': result.get('language_code')}


def gen_sfx(job_dir, sfx_id, prompt, duration, influence, execute):
    job = Path(job_dir)
    raw = job / 'originais'
    raw.mkdir(exist_ok=True, parents=True)
    payload = {'text': prompt, 'duration_seconds': duration, 'prompt_influence': influence}
    marker = ledger.prepare(raw, sfx_id, payload, f'{sfx_id}.mp3')
    out = raw / f'{sfx_id}.mp3'
    if marker.get('status') == 'salvo' and out.exists() and sha(out) == marker.get('sha256'):
        return {'file': str(out), 'reused': True}
    if not execute:
        return {'dry_run': True, 'digest': marker.get('digest', '')[:12]}
    audio, cost = client.sound_effect(prompt, duration, influence)
    out.write_bytes(audio)
    ledger.commit(raw, sfx_id, marker, {'sha256': sha(out), 'character_cost': cost, 'http': 200})
    return {'file': str(out), 'reused': False, 'character_cost': cost}


def gen_music(job_dir, prompt, length_ms, execute):
    job = Path(job_dir)
    raw = job / 'originais'
    raw.mkdir(exist_ok=True, parents=True)
    payload = {'prompt': prompt, 'music_length_ms': int(length_ms)}
    marker = ledger.prepare(raw, 'musica', payload, 'musica.mp3')
    out = raw / 'musica.mp3'
    if marker.get('status') == 'salvo' and out.exists() and sha(out) == marker.get('sha256'):
        return {'file': str(out), 'reused': True}
    if not execute:
        return {'dry_run': True, 'digest': marker.get('digest', '')[:12]}
    audio, cost = client.music(prompt, length_ms)
    out.write_bytes(audio)
    ledger.commit(raw, 'musica', marker, {'sha256': sha(out), 'character_cost': cost, 'http': 200})
    return {'file': str(out), 'reused': False, 'character_cost': cost}
