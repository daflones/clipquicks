# Deploy no EasyPanel — ClipQuick

Dois serviços no mesmo projeto EasyPanel, seguindo o padrão do `platform/docs/04_EASYPANEL.md` e do seekerai.

## Serviços

| Serviço | Dockerfile | Porta | Papel |
|---|---|---|---|
| `backend` | `app/backend/Dockerfile` | 4100 | API Express + worker Remotion + sidecar Python de áudio (ffmpeg, numpy) |
| `frontend` | `app/frontend/Dockerfile` | 3000 | Vite build servido por `server.mjs`, que faz proxy `/api/*` → `BACKEND_INTERNAL_URL` |

O frontend é o único serviço exposto publicamente. O backend fica na rede interna do projeto; o `server.mjs` do frontend encaminha `/api` para `BACKEND_INTERNAL_URL`.

## Variáveis de ambiente

### backend

Obrigatórias:

- `APP_ORIGIN=https://<host-do-frontend>` — origem pública do frontend (CORS). Alternativa: `CORS_ORIGINS` com lista separada por vírgula.
- `CLIPQUICK_AUDIO_PYTHON=python3` — o Dockerfile do backend instala Python 3 + ffmpeg + numpy.
- `CLIPQUICK_EXPORT_DIR=/data/exports` (ou volume montado) — sem isso o worker grava em `../exportação` relativo ao backend.

Chaves de IA (pelo menos uma rota de voz e uma de texto):

- `GROQ_API_KEY` — conversa, interpretação e transcrição Whisper de narrações enviadas.
- `OPENROUTER_API_KEY` — plano criativo multimodal e crítica do MP4 renderizado.
- `ELEVENLABS_API_KEY` (+ `ELEVENLABS_VOICE_ID` opcional) — ativa a narração com tempos por palavra (`with-timestamps`), que destrava plano de deixas, legendas medidas e pacote de áudio. Sem ela, a voz cai para Edge TTS → Maria → silêncio e as legendas usam estimativa de segmento. Também habilita a transcrição de narração própria via Scribe (sem precisar de Groq/Whisper).
- `CLIPQUICK_TTS_FORMAT` / `CLIPQUICK_MUSIC_FORMAT` — `mp3_44100_128` é o teto do tier gratuito; suba para `mp3_44100_192` em plano Creator+.
- `CREDENTIALS_MASTER_KEY` — segredo longo gerado por você; criptografa credenciais BYOK salvas em `data/`.

Operação:

- `CLIPQUICK_RENDER_CONCURRENCY=4` (ajuste aos núcleos do servidor).
- `CLIPQUICK_CHROMIUM` só se o Chrome Headless Shell estiver fora do padrão da imagem.

### frontend

- `BACKEND_INTERNAL_URL=http://backend:4100` — URL interna do serviço backend (nome do serviço no projeto EasyPanel).
- `PORT=3000` (default da imagem).

## Script de provisionamento

`deploy/easypanel.mjs` fala com a API tRPC do EasyPanel (mesmo padrão do `seekerai/apps/web/src/lib/domains/easypanel.ts`):

```bash
export EASYPANEL_URL=https://seu-easypanel.example.com
export EASYPANEL_API_TOKEN=...
export EASYPANEL_PROJECT=clipquick
export EASYPANEL_FRONTEND_SERVICE=frontend
export EASYPANEL_BACKEND_SERVICE=backend

node deploy/easypanel.mjs list            # domínios atuais dos dois serviços
node deploy/easypanel.mjs envs            # tabela de variáveis esperadas por serviço
node deploy/easypanel.mjs attach meu.dominio.com [--www]
node deploy/easypanel.mjs detach meu.dominio.com
```

Domínios são anexados ao **frontend**; `APP_ORIGIN` do backend deve apontar para o mesmo host.

## Pipeline de áudio em produção

- O backend chama o motor Python como subprocesso (`python3 -m cq_audio <cmd>` dentro de `app/backend/audio/`).
- Narração ElevenLabs usa `with-timestamps` + ledger `pedido.json` anti-recobrança: chamada paga repetida com payload diferente é recusada — ao depurar, não apague `sessao-audio/*.pedido.json`.
- O pacote de áudio do job fica em `jobs/<job>/audio/` (stems, `preview_mix`, legendas, `audio_manifest.json`, `quality_report.md`) e é exposto por `GET /api/jobs/:id/package`.

## Verificação pós-deploy

```bash
curl https://<host>/api/health            # via proxy do frontend
curl https://<host>/api/knowledge         # confirma kit embutido (36 arquivos)
```
