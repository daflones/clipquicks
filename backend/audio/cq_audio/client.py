"""Cliente ElevenLabs em stdlib puro (urllib). Sem dependências externas.
A chave chega por variável de ambiente; nunca por argumento de linha de comando.
"""
import base64, json, os, uuid, urllib.request, urllib.error

API = 'https://api.elevenlabs.io/v1'


def api_key():
    key = os.environ.get('CLIPQUICK_ELEVENLABS_KEY') or os.environ.get('ELEVENLABS_API_KEY')
    if not key:
        raise RuntimeError('Chave ElevenLabs ausente no ambiente do sidecar.')
    return key.strip()


def _request(method, path, body=None, headers=None, timeout=120):
    req = urllib.request.Request(
        API + path, data=body, method=method,
        headers={'xi-api-key': api_key(), **(headers or {})},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.read(), dict(res.headers), res.status
    except urllib.error.HTTPError as e:
        detail = e.read()[:400].decode('utf-8', 'replace')
        raise RuntimeError(f'ElevenLabs {path} respondeu {e.code}: {detail}') from e


def tts_with_timestamps(voice_id, text, model_id='eleven_multilingual_v2', settings=None):
    """TTS com alinhamento por caractere — base do palavras.json sem re-transcrever."""
    body = json.dumps({
        'text': text,
        'model_id': model_id,
        'voice_settings': settings or {
            'stability': 0.46, 'similarity_boost': 0.76, 'style': 0.10,
            'use_speaker_boost': True, 'speed': 0.98,
        },
    }).encode('utf-8')
    fmt = os.environ.get('CLIPQUICK_TTS_FORMAT', 'mp3_44100_128')
    raw, headers, _ = _request(
        'POST', f'/text-to-speech/{voice_id}/with-timestamps?output_format={fmt}',
        body, {'content-type': 'application/json', 'accept': 'application/json'},
    )
    payload = json.loads(raw)
    audio = base64.b64decode(payload['audio_base64'])
    return {
        'audio': audio,
        'alignment': payload.get('alignment') or payload.get('normalized_alignment'),
        'request_id': headers.get('request-id') or headers.get('Request-Id'),
        'character_cost': headers.get('character-cost') or headers.get('Character-Cost'),
    }


def _multipart(fields):
    """fields: [(name, value_bytes, content_type|None, filename|None)]"""
    boundary = 'cq' + uuid.uuid4().hex
    parts = []
    for field, value, ctype, fname in fields:
        head = f'--{boundary}\r\nContent-Disposition: form-data; name="{field}"'
        if fname:
            head += f'; filename="{fname}"'
        parts.append(head.encode() + b'\r\n' + (f'Content-Type: {ctype}' if ctype else '').encode()
                      + b'\r\n\r\n' + value + b'\r\n')
    return b''.join(parts) + f'--{boundary}--\r\n'.encode(), boundary


def forced_alignment(audio_path, text, timeout=300):
    """Alinha um take existente (voz do usuário) contra o roteiro exato."""
    audio = open(audio_path, 'rb').read()
    body, boundary = _multipart([
        ('file', audio, 'audio/mpeg', os.path.basename(str(audio_path))),
        ('text', text.encode('utf-8'), 'text/plain; charset=utf-8', None),
    ])
    raw, _, _ = _request(
        'POST', '/forced-alignment', body,
        {'content-type': f'multipart/form-data; boundary={boundary}'}, timeout,
    )
    return json.loads(raw)


def speech_to_text(audio_path, model_id='scribe_v1', language_code='por', timeout=300):
    """Scribe: transcrição real do take com timestamps por palavra."""
    audio = open(audio_path, 'rb').read()
    body, boundary = _multipart([
        ('file', audio, 'audio/mpeg', os.path.basename(str(audio_path))),
        ('model_id', model_id.encode(), 'text/plain', None),
        ('language_code', language_code.encode(), 'text/plain', None),
        ('timestamps_granularity', b'word', 'text/plain', None),
        ('diarize', b'false', 'text/plain', None),
    ])
    raw, _, _ = _request(
        'POST', '/speech-to-text', body,
        {'content-type': f'multipart/form-data; boundary={boundary}'}, timeout,
    )
    return json.loads(raw)


def sound_effect(text, duration_seconds=1.0, prompt_influence=0.45):
    body = json.dumps({
        'text': text[:450], 'duration_seconds': min(30, max(0.5, duration_seconds)),
        'loop': False, 'prompt_influence': prompt_influence,
        'model_id': 'eleven_text_to_sound_v3',
    }).encode('utf-8')
    raw, headers, _ = _request(
        'POST', '/sound-generation?output_format=mp3_44100_128',
        body, {'content-type': 'application/json', 'accept': 'audio/mpeg'},
    )
    return raw, headers.get('character-cost') or headers.get('Character-Cost')


def music(prompt, length_ms, model_id='music_v2_5'):
    body = json.dumps({
        'prompt': prompt[:4100], 'music_length_ms': int(length_ms),
        'model_id': model_id, 'force_instrumental': True,
    }).encode('utf-8')
    raw, headers, _ = _request(
        'POST', f'/music?output_format={os.environ.get("CLIPQUICK_MUSIC_FORMAT", "mp3_44100_128")}',
        body, {'content-type': 'application/json', 'accept': 'audio/mpeg'},
    )
    return raw, headers.get('character-cost') or headers.get('Character-Cost')
