"""Construção e conferência da tabela de palavras (palavras.json).

Formato canônico herdado do estúdio:
  {index, text, start, end, sample_in, sample_out, frame_in, frame_out, source}
com relógio de 48 kHz e 30 fps (1600 amostras por quadro).
"""
import re, unicodedata
from .util import R, SAMPLES_PER_FRAME


def norm_token(s):
    s = unicodedata.normalize('NFD', str(s or ''))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]', '', s.lower())


def tokenize(text):
    return [t for t in re.split(r'\s+', str(text or '').strip()) if t]


def canonical_tokens(script_lines):
    """Palavras do roteiro na ordem exata da fala."""
    tokens = []
    for line in script_lines:
        tokens.extend(tokenize(line.get('text') if isinstance(line, dict) else str(line)))
    return tokens


def _word(index, text, start, end, source, offset=0.0):
    a = max(0.0, float(start) + offset)
    b = max(a, float(end) + offset)
    si, so = int(round(a * R)), int(round(b * R))
    return {
        'index': index, 'text': str(text), 'start': round(a, 6), 'end': round(b, 6),
        'sample_in': si, 'sample_out': so,
        'frame_in': si // SAMPLES_PER_FRAME,
        'frame_out': (so + SAMPLES_PER_FRAME - 1) // SAMPLES_PER_FRAME,
        'source': source,
    }


def from_char_alignment(alignment, source='elevenlabs-with-timestamps'):
    """characters + start/end seconds do endpoint with-timestamps → palavras."""
    chars = alignment['characters']
    starts = alignment['character_start_times_seconds']
    ends = alignment['character_end_times_seconds']
    words, cur = [], []
    for i, ch in enumerate(chars):
        if ch in (' ', '\n', '\t') and cur:
            words.append(cur)
            cur = []
        elif ch not in (' ', '\n', '\t'):
            cur.append(i)
    if cur:
        words.append(cur)
    out = []
    for idx, group in enumerate(words):
        text = ''.join(chars[i] for i in group)
        out.append(_word(idx, text, starts[group[0]], ends[group[-1]], source))
    return out


def from_forced_alignment(payload, source='elevenlabs-forced-alignment'):
    """/v1/forced-alignment → palavras (só type=word; espaços e pausas fora)."""
    out = []
    for item in payload.get('words', []):
        if item.get('type') not in (None, 'word'):
            continue
        t = str(item.get('text', '')).strip()
        if not t:
            continue
        out.append(_word(len(out), t, item.get('start', 0), item.get('end', 0), source))
    return out


def from_scribe_words(payload, source='elevenlabs-scribe'):
    """Scribe /v1/speech-to-text → palavras (só type=word; spacing/audio_event fora)."""
    out = []
    for item in payload.get('words', []):
        if item.get('type') != 'word':
            continue
        t = str(item.get('text', '')).strip()
        if not t:
            continue
        out.append(_word(len(out), t, item.get('start', 0), item.get('end', 0), source))
    return out


def from_whisper_words(words_json, source='groq-whisper', offset=0.0):
    """Converte words[] do Whisper (verbose_json) para a tabela canônica."""
    out = []
    for item in words_json:
        t = str(item.get('word') or item.get('text') or '').strip()
        if not t:
            continue
        out.append(_word(len(out), t, item.get('start', 0), item.get('end', 0), source, offset))
    return out


def offset_words(words, offset_seconds, base_index=0):
    """Desloca uma tabela para um relógio global (concatenação de falas)."""
    return [
        {**w, 'index': base_index + i, 'start': round(w['start'] + offset_seconds, 6),
         'end': round(w['end'] + offset_seconds, 6),
         'sample_in': w['sample_in'] + round(offset_seconds * R),
         'sample_out': w['sample_out'] + round(offset_seconds * R),
         'frame_in': (w['sample_in'] + round(offset_seconds * R)) // SAMPLES_PER_FRAME,
         'frame_out': (w['sample_out'] + round(offset_seconds * R) + SAMPLES_PER_FRAME - 1) // SAMPLES_PER_FRAME}
        for i, w in enumerate(words)
    ]


def lexical_check(tokens_esperados, words):
    """Confere o alinhado contra os tokens canônicos do roteiro.
    Retorna divergências honestas: faltantes, extras e taxa de cobertura."""
    esperados = [norm_token(t) for t in tokens_esperados if norm_token(t)]
    lidos = [norm_token(w['text']) for w in words if norm_token(w['text'])]
    if not esperados:
        return {'ok': True, 'coverage': 0.0, 'missing': [], 'extra': [], 'note': 'roteiro sem tokens'}
    # LCS simples por posição: anda nos lidos procurando o próximo esperado.
    ei, missing, extra_lidos = 0, [], []
    used = [False] * len(lidos)
    for tok in esperados:
        found = False
        for j in range(ei, min(len(lidos), ei + 14)):
            if lidos[j] == tok and not used[j]:
                for skipped in range(ei, j):
                    if not used[skipped]:
                        extra_lidos.append(lidos[skipped])
                        used[skipped] = True
                used[j] = True
                ei = j + 1
                found = True
                break
        if not found:
            missing.append(tok)
    for j in range(len(lidos)):
        if not used[j]:
            extra_lidos.append(lidos[j])
    coverage = round(1 - len(missing) / max(1, len(esperados)), 4)
    return {
        'ok': coverage >= 0.98 and not missing,
        'coverage': coverage,
        'expected': len(esperados),
        'read': len(lidos),
        'missing': missing[:40],
        'extra': extra_lidos[:40],
        'note': '' if coverage >= 0.98 else 'A locução diverge do roteiro canônico — revisar take ou roteiro.',
    }


def build_palavras(words, source, tokens=None, extras=None):
    data = {
        'sample_rate': R, 'fps': 30, 'samples_per_frame': SAMPLES_PER_FRAME,
        'source': source, 'word_count': len(words), 'words': words,
    }
    if tokens:
        data['canonical_tokens'] = tokens
        data['lexical'] = lexical_check(tokens, words)
    if extras:
        data.update(extras)
    return data
