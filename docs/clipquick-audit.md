# Auditoria ClipQuick — 17/12/2026

Auditoria exigida pelo pacote `docs/blueprint/` (PROMPT_DEVIN_CLIPQUICK.md). Toda conclusão cita caminho e símbolo/linha. Estado do repositório: commit `ed9b232` (main), branches de deploy `backend`/`frontend` espelhadas.

## 1. Stack real e como rodar

| Camada | Stack real | Evidência |
|---|---|---|
| Frontend | React 19 + TypeScript + Vite 7 + Tailwind v4 + lucide-react. Sem roteador — hash routing próprio. | `frontend/package.json`, `frontend/src/App.tsx:10-18` |
| Backend | Node 20 + Express 4 + Remotion 4.0.548 (`@remotion/bundler/renderer/transitions/media`) + FFmpeg externo + multer. Sem banco — store JSON em arquivo. | `backend/package.json`, `backend/src/server.js`, `backend/src/store.js` |
| Sidecar de áudio | Python 3 + numpy + edge-tts; motor portado do SeekerAI AudioKit (síntese procedural, mix loudness, manifesto). | `backend/audio/cq_audio/`, `backend/requirements.txt` |
| IA texto | OpenRouter (`google/gemini-2.5-flash-lite` default) ou Groq — dispatcher em `backend/src/ai/groq.js` (`chatJson`, `textProvider`). | `backend/src/ai/openrouter.js`, `backend/src/ai/groq.js` |
| IA direção/crítica | OpenRouter `openai/gpt-4.1-mini` (`OPENROUTER_PLANNER_MODEL`/`CRITIQUE_MODEL`) com grades de quadros 3×3 extraídas por ffmpeg. | `backend/src/ai/creativePlan.js`, `backend/src/ai/frameStrips.js` |
| Voz | ElevenLabs `with-timestamps` (palavras medidas) → edge-tts → Maria → silêncio. Transcrição de narração própria: ElevenLabs Scribe. | `backend/audio/cq_audio/tts.py`, `backend/src/server.js` |
| Persistência | `backend/data/projects.json` único com `{projects, jobs}` — escrita síncrona por `persist()`. | `backend/src/store.js` |

**Rodar**: backend `node src/server.js` (porta 4100); frontend `npm run dev` (5173, proxy `/api`). Verificação: backend `npm test`; frontend `npm run build`.

## 2. Fluxo atual briefing → MP4

```
POST /api/projects (server.js:118)
  → generateScript (workflow/contentPipeline.js) — OpenRouter/Groq, 1 chamada
  → script gravado IN PLACE no projeto (sem revisão nova)
POST /api/projects/:id/narration/generate (server.js)
  → ElevenLabs with-timestamps → palavras.json medidas (sidecar Python)
  → ledger anti-recobrança (cq_audio/ledger.py)
POST /api/projects/:id/render OU chat /conversa (server.js:215/254)
  → startPreviewRender (renderQueue.js:456)
      gate PIPELINE_FORA_DE_ORDEM, dedup activeJobForProject
  → processJob (renderQueue.js):
      analisando-narracao → direcao-criativa-ia (buildCreativePlan, GPT-4.1-mini)
      → plano-de-deixas → renderizando (render.cjs subprocess, Remotion)
      → verificando (ffprobe) → critica-ia (critiqueRenderedVideo)
      → pacote-de-audio (sidecar mix/stems/manifesto) → exportando
  → MP4 em exportação/ + pacote de áudio em jobs/<id>/audio/
```

## 3. Causas dos bugs das capturas — evidências reais

### BUG A — vídeo de cafeteria virou anúncio de fones/música (o bug central)

**Reproduzido e comprovado com frames do render real** (`job-d17bf9cc`, projeto `proj-34a6d121` "Teste fluxo zero", briefing cafeteria):

- Frame 5s: fones de ouvido neon + headline "Cada detalhe importa" — nada de café.
- Frame 12s: fones + "SESSÃO 01 / Conecte-se ao futuro / Ouça agora" (CTA de streaming de música!) com legenda de narração "Prove nosso café especial hoje" por cima.

**Cadeia causal completa:**

1. Projeto sem imagem de produto → `firstImageAsset(project)` retorna nada → `keyVisual` cai no fallback `'art/headphones-neon.webp'` — arte de demo de fones. `renderQueue.js:347`, `AnuncioCinematico.jsx:430`.
2. O diretor GPT-4.1-mini recebe a imagem de fones como entrada visual e escreve direção de música/fones: cenas reais do plano têm headlines "Sinta cada batida", "Mergulhe no som" (`jobs/job-d17bf9cc/props.json` → `creativePlan.cenas`).
3. A composição exige **exatamente 5 cenas** (`AnuncioCinematico.jsx:429`: `plan.cenas.length >= 5 ? slice(0,5) : fallback hardcoded`). O roteiro tinha 4 cenas — os mundos roteiro/render são independentes.
4. Mesmo quando as 5 cenas do plano chegam, o render usa só `layout/headline/caption/transition` — `oQueFazer`, `comoFazer`, `elementos`, `deixa`, `camera` são ignorados. A direção rica é teatro: texto elaborado que não muda pixels.
5. O fallback hardcoded (linhas 438-444) é conteúdo de demo musical ("Pulso. Ouça agora.") — renderiza para qualquer briefing se o plano não tiver exatamente 5 cenas.

**Conclusão: o produto renderiza um vídeo-template de fones com legendas do briefing por cima. A fidelidade ao briefing é zero no visual.**

### BUG B — contagem de cenas/falas "derivando" no histórico

**Veredito nuanciado — não é deriva automática, mas é arquitetura quebrada:**

Timeline real de `proj-34a6d121` (data/projects.json):
- 03:20:47 "Roteiro criado com 5 cenas e 3 falas" (POST /api/projects, server.js:135)
- 03:20:51 "Roteiro atualizado: 3 falas em 5 cenas" (POST /:id/script, server.js:150)
- 03:23:05 "Roteiro atualizado: 4 falas em 4 cenas" (POST /:id/script)

Os dois "atualizado" foram chamados de teste do desenvolvedor (curl), não deriva espontânea — o único emissor da mensagem é o endpoint de regeneração. **Mas os problemas reais confirmados:**

1. **Zero versionamento**: o projeto tem UMA revisão (`rev-90dc35ac` "A") apesar de 3 versões de roteiro. `updateProject` grava o script in-place (`server.js:134,149`); nenhuma revisão é criada em regeneração de roteiro. O passado é apagado.
2. Mensagens não distinguem regeneração explícita de automática nem mostram delta — lê-se como deriva.
3. O roteiro regenera do zero a cada chamada (não patch) — `generateScript` não recebe o script anterior nem instrução de preservação.

### BUG C — render duplicado / preview prometida em andamento

**Confirmado com jobs reais**: dois jobs para o mesmo projeto — `job-d17bf9cc` (03:24:04, painel) e `job-41782f08` (03:31:21, chat). A proteção `activeJobForProject` existe (`renderQueue.js:470-471`) **mas**:

1. O caminho do chat (`server.js:224-238`) não trata `jaEmAndamento`: mesmo quando o job existente é devolvido, posta `interpretation.reply` ("Gerando uma prévia de 15 segundos…") como se nova produção tivesse começado — mensagem mentirosa.
2. A janela 03:24→03:31 teve reinícios do servidor em teste; com `recoverInterruptedJobs` o job anterior morre no boot e a dedup não vê nada ativo — em produção sem reinício a dedup pegaria, mas a mensagem continuaria errada.
3. A prévia pedida às 03:25:17 virou job às 03:31:21 — latência de interpretação de ~6min ou reenvio; em ambos os casos a UX mente ("gerando" sem job real por minutos).
4. Mensagem "Render iniciado pelo painel de produção" duplicada (03:24:04 e 03:31:21) — eventos não deduplicados entre painel e chat.

### BUG D — crítica sem reparo

`critiqueRenderedVideo` (creativePlan.js:322) gera nota/problemas/correções e **termina aí**. Não existe: repair agent, patch de cena, nova revisão por correção, re-render nem re-avaliação. O ciclo `RENDER → QA → FAIL → patch → revisão N+1 → render → QA` (spec 06§6) está **ausente**. A nota vira enfeite na tela.

### BUG E — hero estático / motion fraca

A composição `AnuncioCinematico.jsx` tem 5 layouts fixos (hero-product, macro-detail, sonic-waves, kinetic-type, end-card), todos centrados no MESMO `keyVisual` com zoom/parallax/light-sweep. Não existe: biblioteca de presets, câmera orbit/turntable, cenas tipográficas/procedurais independentes de imagem, layers múltiplos por cena, motion plan vindo do diretor. O "motion" é PNG com zoom — exatamente o anti-padrão do spec (05§4).

### BUG F — autenticação inexistente

Não há auth: rotas hash públicas, `LoginPage` é formulário fake que redireciona (`LoginPage.tsx:7-9`). Os critérios de aceite F (sessão/rotas) não têm nem mecanismo para falhar — em dev é assumido, mas qualquer deploy real expõe tudo de todos. Documentado como decisão de fase, não como bug.

## 4. Matriz requisito → estado

| Requisito (spec) | Path/símbolo | Estado | Gap |
|---|---|---|---|
| Briefing é contrato; sem substituição de sujeito | `renderQueue.js:347` `firstImageAsset`; `AnuncioCinematico.jsx:430` | **quebrado** | fallback silencioso para arte demo de fones; planner dirige o sujeito errado |
| Cenas canônicas com IDs estáveis, soma = duração | `contentPipeline.js` scenes ≠ `AnuncioCinematico` 5-fixas | **quebrado** | roteiro e render são mundos independentes |
| Revisionamento de projeto | `store.js addRevision`; revisões só criadas por edit-proposal do chat | **parcial** | roteiro/narração/render não versionam; 1 revisão para tudo |
| Idempotência/dedup render | `renderQueue.js:470` dedup existe | **parcial** | caminho do chat não honra `jaEmAndamento`; mensagens duplicam |
| jobStatus vs workflowStage vs reviewStatus vs artifactStatus | stages do job existem (`renderQueue.js STAGES`) | **parcial** | não há artifactStatus/reviewStatus separados; preview não marca desatualizada |
| Preview = mesma revisão do export | snapshot existe (`renderQueue.js:479`) | **parcial** | preview/export mesmo caminho, mas sem revisão real para pinar |
| QA dupla camada + reparo | verificação ffprobe existe; crítica GPT existe | **parcial** | falta reparo/re-render/re-avaliação; issues sem requirementId/sceneId/timecode estruturado |
| Motion programático real + presets | composição fixa 5 layouts | **ausente** | sem biblioteca de presets, sem layers, sem câmera real |
| ModelRouter por capacidade/custo | models por env var | **parcial** | env vars fixas, sem catálogo/rotas/fallback por tarefa |
| Telemetria real de progresso | progresso do subprocesso Remotion + timestamps | **implementado** | — |
| Recuperação de jobs no boot | `store.js recoverInterruptedJobs` | **implementado** | — |
| Narração medida por palavra → deixas/legendas | sidecar with-timestamps | **implementado** | — |
| Ledger anti-recobrança de custos | `cq_audio/ledger.py` | **implementado** | — |
| Análise de referências por shots | `references.js` ficha de estilo via strips | **parcial** | sem detecção de cortes/shots com timecodes; keep/replace/adapt não estruturado |
| Auth/sessão/rotas | inexistente | **ausente** | dev-mode assumido; bloqueia deploy multiusuário |
| Upload de imagem de produto pelo usuário | assets import existem | **parcial** | wizard não pede imagem do produto; sem upload, cai no fallback demo |

## 5. Risco técnico principal

**O renderer é um template fechado de 5 cenas que não conhece o projeto.** Toda a inteligência upstream (roteiro, direção GPT-4.1, narração medida) deságua num vídeo-fixo de fones. Consertar consistência/estado sem transformar a composição em dirigida-por-cenas continua entregando vídeo errado — só que com telemetria bonita. As duas frentes precisam andar juntas no P0: (a) nunca mais renderizar conteúdo de demo/sujeito errado; (b) composição dirigida pelas cenas canônicas do roteiro.

## 6. Comandos de verificação baseline

- Backend: `cd app/backend && npm test` (passa em ed9b232)
- Frontend: `cd app/frontend && npm run build` (passa)
- Render parcial: `node src/render.cjs --composition AnuncioCinematico --props <props> --out x.mp4 --frames 0-30`
- GPU: `CLIPQUICK_GL=angle` medido 15,6s/150 frames vs ~257s software (~16×)
