# backclipquick

Worker e API local do ClipQuick. Ele executa o fluxo central: briefing/bruto, análise audiovisual por IA, direção criativa estruturada, narração, conversa em PT-BR, render Remotion, crítica de qualidade e exportação validada na pasta `exportação`.

## Instalação e execução

```sh
npm install
python -m pip install --user -r requirements.txt
cp .env.example .env
npm run dev
```

API em `http://localhost:4100`.

## Configuração de IA e voz

- `OPENROUTER_API_KEY`: análise visual/vídeo/áudio e planejamento criativo de baixo custo. Padrão: `google/gemini-2.5-flash-lite`.
- `GROQ_API_KEY`: interpretação semântica da conversa, análise de texto e transcrição Whisper de narrações enviadas. Padrões: `qwen/qwen3.8-27b` e `whisper-large-v3-turbo`.
- `ELEVENLABS_API_KEY`: narração premium quando existir.
- Sem ElevenLabs, o worker tenta Edge TTS neural pt-BR (`pt-BR-AntonioNeural`) e, por último, a voz local Microsoft Maria no Windows.

As chaves ficam somente no `.env` local, que está no `.gitignore`.

## Pipeline de render

1. Se houver narração enviada pelo usuário, o Groq Whisper transcreve e extrai segmentos com tempos.
2. O OpenRouter analisa o material disponível — proxy do vídeo bruto, imagens de referência/key visual e a trilha — junto com briefing, guia de estilo, roteiro e operações da revisão.
3. A IA devolve um plano criativo JSON normalizado: cenas, layouts, copy, paleta, câmera, elementos e transições.
4. Se não houver narração enviada, o roteiro final é sintetizado por ElevenLabs/Edge TTS e transcrito para sincronizar legendas e mixagem.
5. O Remotion renderiza o anúncio cinematográfico com produto real, ondas medidas da trilha, transições com motion blur, ducking sob a voz e CTA limpo.
6. FFmpeg valida codec, dimensão, duração e RMS; o OpenRouter faz uma crítica visual final que fica no job para revisão.

## Demonstração executada

```sh
npm run render:demo
npm run verify:stems
npm test
```

A demonstração cria/atualiza o projeto “Pulso — anúncio IA ClipQuick”, registra o diálogo e gera duas prévias reais de 15 s na pasta `../exportação`. Os nomes finais mudam conforme o hash do job; o manifesto `clipquick-verificacao-previas.json` aponta os artefatos exatos.

## Endpoints principais

- `GET /api/health` — motores, modelos de IA configurados, destino e disponibilidade de voz.
- `POST /api/projects` — cria projeto a partir de briefing ou modo de edição de brutos.
- `GET /api/local-media` — descobre arquivos nas pastas autorizadas `videos brutos` e `referencias` sem renomear nem mover originais.
- `POST /api/projects/:id/import-local` — importa um caminho autorizado, extrai metadados com FFprobe e copia um proxy de trabalho para `public/imported/`.
- `POST /api/projects/:id/messages` — Groq interpreta PT-BR e cria prévia/revisão; fallback determinístico local se a API falhar.
- `POST /api/projects/:id/revisions/:revisionId/accept` — promove revisão.
- `POST /api/narration` — gera narração por ElevenLabs/Edge TTS/voz local.
- `POST /api/projects/:id/narration` — recebe upload de narração, transcreve com Groq Whisper e analisa intenção/cues visuais.
- `GET /api/jobs/:id` — progresso, provedor da análise, custo estimado, crítica de qualidade, artefatos e verificação.

## Motores e skills nesta fatia

- OpenRouter multimodal: leitura de vídeo/imagem/áudio e direção criativa.
- Groq: conversa operacional em PT-BR, Whisper e análise de narração.
- Remotion 4.0.548: composição cinematográfica, transições `linearBlur`, `crossZoom`, `filmBurn`, `blurSlide`, `pushCut`, motion blur, tipografia editorial, mix e render H.264/AAC.
- FFmpeg/FFprobe: validação de arquivo, proxy de análise, metadados, envelope de áudio e medição RMS.
- Edge TTS/ElevenLabs: narração em PT-BR.

## Limitações conhecidas

- A IA decide direção, roteiro e elementos, mas o executável visual ainda usa layouts Remotion controlados; ela não edita código arbitrariamente.
- O modo de bruto implementa análise, ingestão e composição guiada; não é ainda uma timeline completa com split/trim/ripple manual e SRT editável.
- Auth/Supabase/RLS/Edge Functions e deploy EasyPanel ainda não foram aplicados por falta de configuração desses serviços nesta sessão.
- Jobs em execução não retomam automaticamente se o worker for reiniciado.
