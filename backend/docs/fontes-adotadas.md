# Fontes adotadas e pins desta implementação

Consulta orientada por `ClipQuick-Kit/pesquisa/GITHUB.md` em 06/12/2026.

| Fonte | Versão/revisão usada | Uso no ClipQuick | Resultado |
| --- | --- | --- | --- |
| Remotion / @remotion/bundler / @remotion/renderer / @remotion/transitions | 4.0.548 | Composição React, máscaras de transição, tipografia cinética, áudio e render MP4 H.264/AAC | Executado com sucesso; duas prévias de 15 s renderizadas em `../exportação` |
| React / React DOM | 19.2.0 | Componentes das composições Remotion e frontend | Build executado |
| FFmpeg/FFmpeg full build gyan.dev 9.0.2 | binário do PATH | FFprobe, validação de streams, extração de frames e medição RMS | Executado com sucesso |
| Express | 4.21.2 | API local e worker HTTP | Executado com sucesso |
| Multer | 2.0.2 | Upload de narração | Endpoint implementado |
| ElevenLabs Text-to-Speech API | modelo `eleven_multilingual_v2`, voz por `ELEVENLABS_VOICE_ID` | Narração profissional quando houver chave | Integração implementada; não executada porque `ELEVENLABS_API_KEY` não estava configurada |
| Microsoft Speech API local | voz Microsoft Maria Desktop pt-BR | Fallback offline de narração | Executado; narração WAV de 14,8 s usada nas duas exportações |
| Instrument Sans / Inter | arquivos OFL do kit | Tipografia do frontend e dos vídeos | Integrado localmente |
| Magic UI Magic Card / Interactive Hover Button | estudo das revisões fixadas no kit, implementação própria em CSS/React | Luz menta nos cards e CTA com seta | Integrado ao frontend; nenhum código copiado verbatim |
| HyperFrames | repositório e template de oficina do kit inspecionados | Referência para overlays/cartelas | Ainda não promovido a executor independente; sobreposição foi implementada na composição Remotion desta fatia |
| faster-whisper / OCR / PySceneDetect | pesquisa lida | ASR/OCR/cortes de referência | Não implementado nesta fatia; permanece no backlog técnico |
| Supabase / EasyPanel | documentação indicada pelo kit | Auth, Postgres, Storage, deploy | Arquitetura prevista; segredos/deploy não configurados nesta sessão |

## Motivo de alternativas

- A voz local Microsoft Maria foi usada apenas como fallback mensurável porque a chave ElevenLabs não existe no ambiente. Nenhuma mídia pessoal foi enviada a provedor externo.
- A composição Pulso usa arte procedural e a trilha do kit para provar render, revisão e mix sem depender de mídia privada do Eduardo.
- O kit permanece fora dos repositórios; apenas mídia pública de demonstração foi copiada para `frontclipquick/public/clipquick/`.
