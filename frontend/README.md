# frontclipquick

Frontend React/TypeScript do ClipQuick em português do Brasil.

## Executar

```sh
npm install
cp .env.example .env
npm run dev
```

Abra `http://localhost:5173`. O worker precisa estar em `http://localhost:4100` para criar projetos, interpretar mensagens, analisar mídia e renderizar.

## O que está integrado

- Landing completa com a copy e a direção visual do kit.
- Mídia do kit copiada para `public/clipquick/`: marca, fontes, hero, banner, exemplos, filmes, GIFs/MP4s de ferramentas e guias.
- Fundo grafite com luz verde-petróleo animada e grão local.
- Cards com foco de luz menta que acompanha o cursor, também responsivos a foco/toque.
- Dashboard com entradas “Editar meus vídeos” e “Criar do zero”, projetos persistidos, exemplos e mapeamento das pastas reais `videos brutos`, `referencias` e `exportação`.
- Editor com conversa semântica via Groq, prévia MP4 real, comparação A/B com playhead preservado, aceitar revisão, upload/geração de narração e progresso real do job.
- Painel de direção/crítica por IA mostrando provedor, modelo, custo estimado, objetivo criativo e nota de qualidade do OpenRouter quando o job termina.
- Admin inicial de planos e preços, com edição publicável no backend local.

## Fluxo de demonstração

1. Abra o dashboard.
2. Entre no projeto “Pulso — anúncio IA ClipQuick” ou crie um projeto do zero.
3. Envie: `Me mostra os primeiros 15 segundos.`
4. Envie: `Entre 6 e 9 segundos, deixa o produto mais neon e cinematográfico. E baixa a trilha só nos três segundos finais para a voz fechar limpa. Deixa o resto igual.`
5. Compare A/B e baixe os MP4s gerados em `../exportação`.

## Limitações conhecidas

- Login/cadastro são telas de desenvolvimento; Supabase Auth ainda precisa ser conectado.
- A timeline visual é uma representação da revisão; as operações manuais de split/trim/ripple ainda não estão implementadas no cliente.
- O modo de bruto já importa mídia local e aplica tratamento guiado por IA, mas não substitui ainda o editor completo.
