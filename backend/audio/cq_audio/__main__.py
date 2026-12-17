"""CLI do motor de áudio. Chamado pelo backend Node via subprocess.

  python -m cq_audio tts-words     --job DIR --lines-file F|--text T --voice-id V [--execute]
  python -m cq_audio align-upload  --job DIR --audio F --text-file F --lines-file F [--execute]
  python -m cq_audio align-whisper --job DIR --words-file F [--offset-secs S]
  python -m cq_audio sfx           --job DIR --id NOME --prompt T [--duration S] [--execute]
  python -m cq_audio music         --job DIR --prompt-file F --length-ms N [--execute]
  python -m cq_audio mix           --job DIR [--film-seconds S]

Sem --execute, chamadas pagas só registram o pedido e saem (dry-run).
A chave ElevenLabs entra por CLIPQUICK_ELEVENLABS_KEY no ambiente do processo.
"""
from pathlib import Path
import argparse, json, sys
from .util import put, get
from .words import from_whisper_words, build_palavras, canonical_tokens


def _json_lines(arg):
    return json.loads(Path(arg).read_text(encoding='utf-8')) if arg else []


def main(argv=None):
    p = argparse.ArgumentParser(prog='cq_audio')
    sub = p.add_subparsers(dest='cmd', required=True)
    for name in ('tts-words', 'align-upload', 'transcribe', 'sfx', 'music'):
        s = sub.add_parser(name)
        s.add_argument('--job', required=True)
        s.add_argument('--execute', action='store_true')
    sub.choices['tts-words'].add_argument('--lines-file')
    sub.choices['tts-words'].add_argument('--text')
    sub.choices['tts-words'].add_argument('--voice-id')
    sub.choices['tts-words'].add_argument('--model', default='eleven_multilingual_v2')
    sub.choices['align-upload'].add_argument('--audio', required=True)
    sub.choices['align-upload'].add_argument('--text-file', required=True)
    sub.choices['align-upload'].add_argument('--lines-file')
    sub.choices['transcribe'].add_argument('--audio', required=True)
    sub.choices['transcribe'].add_argument('--lines-file')
    sub.choices['sfx'].add_argument('--id', required=True)
    sub.choices['sfx'].add_argument('--prompt', required=True)
    sub.choices['sfx'].add_argument('--duration', type=float, default=1.0)
    sub.choices['sfx'].add_argument('--influence', type=float, default=0.45)
    sub.choices['music'].add_argument('--prompt-file', required=True)
    sub.choices['music'].add_argument('--length-ms', type=int, required=True)

    s = sub.add_parser('align-whisper')
    s.add_argument('--job', required=True)
    s.add_argument('--words-file', required=True)
    s.add_argument('--offset-secs', type=float, default=0.0)
    s.add_argument('--lines-file')

    s = sub.add_parser('mix')
    s.add_argument('--job', required=True)
    s.add_argument('--film-seconds', type=float)

    s = sub.add_parser('sfx-timeline')
    s.add_argument('--job', required=True)
    s.add_argument('--out', required=True)
    s.add_argument('--seconds', type=float, required=True)

    args = p.parse_args(argv)
    job = Path(args.job)
    job.mkdir(exist_ok=True, parents=True)

    if args.cmd == 'tts-words':
        from .tts import synthesize_lines
        if args.lines_file:
            lines = _json_lines(args.lines_file)
        else:
            lines = [{'text': args.text or '', 'voice_id': args.voice_id}]
        out = synthesize_lines(job, lines, args.model, args.execute, args.voice_id)
    elif args.cmd == 'align-upload':
        from .tts import align_uploaded_voice
        text = Path(args.text_file).read_text(encoding='utf-8')
        out = align_uploaded_voice(job, args.audio, text, _json_lines(args.lines_file), args.execute)
    elif args.cmd == 'transcribe':
        from .tts import transcribe_uploaded_voice
        out = transcribe_uploaded_voice(job, args.audio, _json_lines(args.lines_file), args.execute)
    elif args.cmd == 'align-whisper':
        payload = get(args.words_file)
        raw_words = payload.get('words', payload) if isinstance(payload, dict) else payload
        words = from_whisper_words(raw_words, offset=args.offset_secs)
        put(job / 'palavras.json',
            build_palavras(words, 'groq-whisper', canonical_tokens(_json_lines(args.lines_file))))
        out = {'words': len(words)}
    elif args.cmd == 'sfx':
        from .tts import gen_sfx
        out = gen_sfx(job, args.id, args.prompt, args.duration, args.influence, args.execute)
    elif args.cmd == 'music':
        from .tts import gen_music
        out = gen_music(job, Path(args.prompt_file).read_text(encoding='utf-8'), args.length_ms, args.execute)
    elif args.cmd == 'mix':
        from .mix import mix_package
        out = mix_package(job, args.film_seconds)
    elif args.cmd == 'sfx-timeline':
        from .mix import sfx_timeline
        from .util import R, write
        palavras = get(job / 'palavras.json')
        plan = get(job / 'plano_de_deixas.json') if (job / 'plano_de_deixas.json').exists() else {'cues': []}
        n = round(args.seconds * R)
        fx, events = sfx_timeline(job, palavras['words'], plan, n)
        write(args.out, fx)
        out = {'file': args.out, 'seconds': args.seconds,
               'placed': sum(1 for e in events if 'error' not in e),
               'errors': [e for e in events if 'error' in e]}
    json.dump(out, sys.stdout, ensure_ascii=False)
    sys.stdout.write('\n')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
