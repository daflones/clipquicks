# Padrões de componentes — specs absorvidas do 21st.dev (dez/2026)
Cada spec descreve COMPORTAMENTO, não só aparência. Referência permanente para implementação no ClipQuick.

## Progresso de pipeline (render do estúdio) — NÚCLEO
### Staged Progress Bar (@dhxwhy) — spec mais importante do crawl
- Uma barra dividida em **estágios nomeados com pesos** (ex.: Direção 10%, Render 60%, Verificação 10%…)
- O **rótulo do estágio atual cavalga a cabeça do fill** — a pessoa sabe O QUE está acontecendo, não só %
- Estágios concluídos mudam de cor; estágio com falha vira destructive com **pill de Retry** + onRetry
- Ao concluir, colapsa num **pill "Done"** em vez de barra cheia parada
- Valor desconhecido → shimmer indeterminado; `role=progressbar` com aria-valuetext por estágio; respeita reduced-motion
- Uso declarado: uploads, deploys, imports, **AI generation jobs** — nosso caso exato

### Animated Circular Progress (@dillionverma) — gauge circular com % para o botão/card de render
### Number Flow (@barvian) — transição animada de números (progresso 42→43% rola como odômetro), dependency-free, acessível
### Steps (vertical-with-descriptions, icon-steps, checkmarks) — stepper vertical com descrição por passo; error-step em vermelho

## Navegação / shell do app
### Rail Panel Sidebar (@dhxwhy) — O shell do editor
- Icon rail + painel de contexto por seção; **marcador ativo desliza** ao longo do rail
- Conteúdo do painel **entra pela direção do movimento** (cima/baixo)
- Desafixado: painel dobra no rail; hover/focus no rail → painel **espiada flutuante** sobre o conteúdo
- Setas/Enter/Escape, aria-current, reduced motion, light+dark — "workspace app shells"
### Liquid Glass Expandable/Spotlight/Contour Navigation (@automateflows) — vidro líquido com spotlight que segue o cursor
### Meniscus / Crest Liquid Tab Bar (@codeandchill) — tab bar inferior líquida com indicador que flui
### Glide Pill Tabs / Capsule Tabs / Segmented Tabs — pill que desliza entre abas (shared-layout)
### Floating Glassmorphic Navbar c/ Morphing Pill (@themeocean) — pill transiciona com shared-layout do Framer Motion, drawer mobile, blur sutil — navbar da landing

## Botões — micro-interação total
### Tide Download Button (@codeandchill) — seta deitada, rim enche com ripple, vira check em pé; skins, estados cancel/fail
### Gulp Delete Button — delete animado com undo
### Liquid Glass Button (7,5k usos) / Apple Tahoe Liquid Glass Button — vidro líquido com refração
### Shiny Button — brilho varrendo; Texture Button — textura tátil; Water Ripple — ripple ao clique
### Eclipse Button (loading state) — loading dentro do próprio botão

## Chat / IA
### Claude-style Chat Input (@sensewood8) — textarea auto-resize polido, preview de anexos, quick action chips, "swoosh" underline
### Agent Chat (@21st) — shell completo: lista scrollável + composer, bubbles user/assistant, estados de erro, attachment chips, empty state centrado
### AI Suggestions (@educalvolpz) — chips de follow-up que **entram escalonados** após resposta e se limpam ao escolher
### AI Task List (@educalvolpz) — checklist de plano de agente com subtasks aninhadas; estados pending/running/done/failed **transicionam no lugar**
### AI Thinking and Tool calls (@jahed) — trace estilo Claude/Cursor: raciocínio aninhado, outputs de terminal, diff inspect — painel "o que a IA está fazendo"
### V0 AI Chat, Ai chat input, Shining Text, Streaming Text — texto que streama; shining text com brilho correndo
### Message loading / Thinking Orbs — orbes pensantes como indicador de IA trabalhando

## Vídeo / mídia
### HoverPlayCard (@ruixen) — hover toca muted, sai pausa; clique assume controle com som — PERFEITO p/ cards de referência e projetos
### Video Player (@preetsuthar17, HextaUI) — controles completos + atalhos de teclado
### Chapter Player (@louisstudios) — player com capítulos (cenas do vídeo!)
### Video Synced Steps (@goosen-x) — passos sincronizados ao vídeo — guia de leitura!
### Video Ambient — glow ambiente atrás do player espelhando cores do vídeo
### Scroll expansion hero (@arunachalam) — 11,6k usos: mídia expande com scroll
### Cinema Grain Preloader — grão de cinema como preloader do render

## Upload
### Animated File Upload (@educalvolpz) — dropzone com estados animados, lista de arquivos, validação de tamanho, remove
### Halo Dropzone (@cult-ui) — halo glow no drag-over; File Drop Physics — física ao soltar
### Audio Upload Card (@isaiahbjork) — card específico de áudio — upload de narração!

## Selects / forms
### AI Model Select (@senommu) — seletor de modelo com descrição — adaptar p/ VOZES
### Select with Description Items — opções com descrição extra
### Combobox c/ search + flag — busca dentro do select (biblioteca de vozes!)
### Morph Select — trigger morfa no painel

## Texto / landing
### Blur Fade / Blur In / Word Pull Up (@dillionverma) — fade com blur escalonado por palavra
### Hyper Text — scramble de caracteres estilo hacker; Morphing Text — palavras que morfam em loop
### Animated Shiny Text — brilho correndo no texto; Text Rotate — rotação de palavras no hero
### Number Flow — contagens animadas (stats da landing)
### Apple Hello Effect — flourishes caligráficos; Vertical Cut Reveal — corte vertical revelando
### Text Cursor Proximity Scale — letras incham perto do cursor

## Fundos / atmosfera
### Serafim: Jade Sky, Violet Nocturne, Marine Foam, Iris Petal — gradientes orgânicos profundos (não genéricos!)
### Aurora, Mesh Gradient, Fluid Field — aurora boreal animada
### Dot Grid / Sonar Grid / Kinetic Grid — grids técnicos com pulso sonar — CARA DE ESTÚDIO/ENGRENAGEM
### Grainy Light Leak Shader / Velvet Haze — grão + light leak cinematográfico
### Scroll Gradient Reveal — gradiente responde ao scroll

## Dashboards
### Liquid Glass Dashboard v2 (@automateflows) — slab de vidro sobre foto, cards tinted, slider de frost ao vivo, charts GSAP
### Fernly/Kestrel/Halden/Corbel (@codeandchill) — kanban, marketing analytics, CRM pipeline — densidade profissional
### Stats Bento / Advanced Stats — bentos de métricas; Delta Badge — variação com seta
### Segmented Meter / Rate Limit Meter — medidores segmentados (créditos!)

## Técnica de implementação observada
- Maioria usa framer-motion OU CSS puro com Web Animations API; lucide-react é o padrão de ícones
- "every state, every animation, every detail" — estados hover/active/focus/disabled/loading SEMPRE desenhados
- prefers-reduced-motion respeitado em tudo; aria completo
- Tudo é copy-paste owned — adaptar livremente
