"""Utilidades de áudio: FFmpeg por pipes, leitura/escrita WAV 48k, níveis.
Sem scipy e sem rede — apenas numpy + ffmpeg/ffprobe no PATH.
"""
from pathlib import Path
import json, math, subprocess, hashlib
import numpy as np

R = 48000
FPS = 30
SAMPLES_PER_FRAME = R // FPS  # 1600


def ff(args, data=None, check=True):
    return subprocess.run(
        ['ffmpeg', '-loglevel', 'error', '-nostdin', '-y'] + args,
        input=data, check=check, capture_output=True,
    ).stdout


def info(p):
    out = subprocess.check_output([
        'ffprobe', '-v', 'error',
        '-show_entries', 'stream=sample_rate,channels,codec_name,duration_ts,time_base:format=duration',
        '-of', 'json', str(p),
    ])
    return json.loads(out)


def read(p, channels=2, sr=R):
    """Decodifica qualquer fonte para f32 estéreo/mono 48k via ffmpeg."""
    y = ff([
        '-i', str(p), '-map', '0:a:0',
        '-af', f'aresample={sr}:resampler=soxr:precision=28',
        '-ar', str(sr), '-ac', str(channels),
        '-f', 'f32le', 'pipe:1',
    ])
    return np.frombuffer(y, dtype='<f4').reshape((-1, channels)).astype(float)


def write(path, x, sr=R):
    x = np.asarray(x)
    assert np.all(np.isfinite(x)) and peak(x) < 1.0, f'nível inválido em {path}'
    path = Path(path)
    path.parent.mkdir(exist_ok=True, parents=True)
    channels = 1 if x.ndim == 1 else x.shape[1]
    ff([
        '-f', 'f32le', '-ar', str(sr), '-ac', str(channels),
        '-i', 'pipe:0', '-map_metadata', '-1', '-c:a', 'pcm_s24le', str(path),
    ], np.ascontiguousarray(x, dtype='<f4').tobytes())


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def put(p, data):
    p = Path(p)
    p.parent.mkdir(exist_ok=True, parents=True)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf-8')


def get(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))


def db(g):
    return 10 ** (g / 20)


def peak(x):
    return float(np.max(np.abs(x))) if len(x) else 0.0


def rms(x):
    return float(np.sqrt(np.mean(np.square(np.asarray(x, dtype=float))))) if len(x) else 0.0


def gain(x, target_peak_db):
    return x * (db(target_peak_db) / max(peak(x), 1e-12))


def tgrid(seconds):
    return np.arange(round(R * seconds)) / R


def sstep(t, a, b):
    z = np.clip((t - a) / max(b - a, 1e-9), 0, 1)
    return z * z * (3 - 2 * z)


def taper(t, attack=0.005, release=0.03):
    return sstep(t, 0, attack) * (1 - sstep(t, t[-1] - release, t[-1]))


def at(buf, start_seconds, x):
    """Soma x dentro de buf começando em start_seconds (permite início negativo)."""
    k = int(round(start_seconds * R))
    offset = max(-k, 0)
    k = max(0, k)
    n = min(len(buf) - k, len(x) - offset)
    if n > 0:
        buf[k:k + n] += x[offset:offset + n]


def loud(path):
    """Medição loudnorm (1ª passada). Não altera o arquivo."""
    r = subprocess.run(
        ['ffmpeg', '-hide_banner', '-nostdin', '-i', str(path),
         '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9:print_format=json', '-f', 'null', '-'],
        capture_output=True, check=True,
    ).stderr.decode()
    parsed = json.loads(r[r.rfind('{'):r.rfind('}') + 1])
    return {k: float(parsed['input_' + k]) for k in ('i', 'tp', 'lra')}


def norm(x, path, goal=-15.0):
    """Ganho transparente até o alvo; teto suave só quando o pico impede a meta."""
    report = {}
    for step in range(4):
        if step == 0:
            x = gain(x, -3.0)
        write(path, x)
        report = loud(path)
        if report['tp'] <= -1.41 and abs(report['i'] - goal) <= 0.25:
            break
        up = goal - report['i']
        z = x * db(up)
        if report['tp'] + up > -1.65:
            c, b = 0.53, 0.796
            z = np.sign(z) * np.where(np.abs(z) < c, np.abs(z),
                                      c + (b - c) * np.tanh((np.abs(z) - c) / (b - c)))
        x = z
    if report['tp'] > -1.4 or abs(report['i'] - goal) > 1.0:
        raise ValueError(f'Rever dinâmica de {Path(path).name}: {report}')
    return report


def word_gate(words, n):
    """Máscara booleana de amostras cobertas por fala medida."""
    gate = np.zeros(n, dtype=bool)
    for w in words:
        a = max(0, int(w['sample_in']))
        b = min(n, int(w['sample_out']))
        if b > a:
            gate[a:b] = True
    return gate


def onset_sample(x, fraction=0.02, window=240):
    """Primeiro bloco acima de fraction × energia máxima — o ataque real do efeito."""
    if x.ndim > 1:
        e = (x ** 2).mean(axis=1)
    else:
        e = x ** 2
    blocks = e[: len(e) // window * window].reshape(-1, window).mean(axis=1)
    if not len(blocks):
        return 0
    hit = np.where(blocks > blocks.max() * fraction)[0]
    return int(hit[0]) * window if len(hit) else 0


def loudest_sample(x, window=240):
    e = (x ** 2).mean(axis=1) if x.ndim > 1 else x ** 2
    blocks = e[: len(e) // window * window].reshape(-1, window).mean(axis=1)
    return int(np.argmax(blocks)) * window + window // 2 if len(blocks) else 0
