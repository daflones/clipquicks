# ClipQuick — DESIGN SPEC (síntese do crawl, dez/2026)
Decisões concretas por superfície. Direção: **estúdio cinematográfico tecnológico** — denso, preciso, escuro, com energia menta. Nada de cara de IA genérica: nada de gradiente roxo-rosa aleatório, nada de ilustração stock, nada de copy vazia.

## Identidade
- Fundo: ink profundo (#07090c) com aurora radial sutil menta/violeta em cantos fixos + dot grid técnico com pulso sonar em áreas de trabalho (cara de engrenagem/estúdio)
- Vidro: blur 18-24px + saturate 1.3, borda rgba(255,255,255,0.08), highlight inset top, sombra profunda
- Acento menta #76E4BD (marca) + violeta #8b5cf6 secundário + ouro #f5c96b para premium/cta final
- Tipografia: Space Grotesk display (títulos, números grandes) + Inter corpo
- Movimento: springs com overshoot leve; fade-up escalonado em listas; blur-fade em títulos; NUNCA linear; reduced-motion respeitado
- Texto: PT-BR impecável, direto, profissional — copy de produto real, não de demo

## LANDING (pública, conversiva)
Copy promessa frontal: **"Você descreve o vídeo. O estúdio dirige, narra e entrega."** — subhead provando o diferencial (direção de verdade com IA que analisa seu material, narração com tempo de palavra exato, render verificado). 
Estrutura:
1. Navbar flutuante glass que **afina no scroll** + pill morfando entre links (ref: Apple Navbar codexrui + themeocean morphing pill)
2. Hero: spotlight radial que segue o cursor revelando textura de film-strip (ref: spotlight-reveal-hero); título com blur-fade escalonado por palavra; palavras rotativas no diferencial (Text Rotate); CTA duplo; **mockup do editor em vidro** com timeline visível
3. Faixa de prova: como funciona em 3 passos numerados (Number Flow) — Descreva → Estúdio dirige e narra → Receba verificado
4. Features em bento grid (ref: bento 620 componentes): direção criativa IA / narração medida palavra a palavra / vozes clonadas + biblioteca / referências de estilo visuais / crítica do diretor / pacote de áudio pro — cards com spotlight seguindo mouse
5. Demonstração: player com frame do pipeline + etapas animadas
6. CTA final forte + footer enxuto
Sem ilustrações: tipografia grande, vidro, grids, brilho — "tecnológico de verdade".

## DASHBOARD (/app)
- Shell: rail panel sidebar (ref: rail-panel-sidebar) — icon rail + painel de contexto deslizante
- Header: saudação + busca que expande animada (Animated Search Bar)
- Grid de projetos: cards vidro com **hover-play muted** do último render (ref: HoverPlayCard), status pill ao vivo (renderizando → staged mini bar), tempo relativo, progresso com Number Flow
- Card "Novo projeto" tracejado com halo no hover
- Sugestões: chips que entram escalonados (ref: AI Suggestions) — "anúncio de 15s para…", baseadas no histórico
- Stats bento compacto: renders este mês, créditos, minutos de narração (Segmented Meter)

## EDITOR — cadência em passos (coração)
Stepper superior com indicador de **energia que voa** até o passo ativo (ref: glassy nav tabs):
1. **Roteiro** — briefing + IA escreve; guia de leitura com instruções por fala
2. **Narração** — TRAVADO até roteiro. VoicePicker com preview play, tabs "Minhas vozes/Biblioteca" com busca; upload de voz própria com dropzone animada; análise de divergência
3. **Referências** — hover-play cards, fichas de estilo extraídas por IA
4. **Produção** — TRAVADO até narração. Render com **Staged Progress Bar** (label cavalgando o fill, estágios nomeados, retry pill em falha, colapsa em Done)
5. **Entrega** — player completo com capítulos por cena, crítica do diretor (nota, veredito), pacote de áudio, exportação
- Chat copiloto estilo Claude: composer auto-resize, chips de ação rápida contextuais ao passo, messages com trace de IA (o que o diretor decidiu)
- Passos travados mostram O QUE falta, não só cadeado

## Componentes próprios a construir (complexos, não triviais)
1. **StagedProgress** — barra de estágios nomeados com label na cabeça do fill + histórico timestamps + retry/done pills (spec completa em 01-padroes)
2. **VoicePicker** — lista com wave animada ao tocar preview, badges de categoria, busca na biblioteca com debounce, selecionado com glow
3. **HoverVideoCard** — hover toca muted / clique com som
4. **SceneChapterPlayer** — player com capítulos das cenas do plano criativo
5. **GlassNavPill** — navbar com pill shared-layout
6. **SpotlightCard** — card com spotlight radial seguindo mouse
7. **AnimatedNumber** — número odômetro
8. **SuggestionChips** — entrada escalonada
9. **Dropzone** — drag states animados com halo
10. **AITrace** — trace de raciocínio do diretor (colapsável, estilo Claude tool-calls)

## Implementação
- Tailwind v4 + tokens em styles.css; framer-motion NÃO — CSS/WAAPI sempre que possível (lição codexrui: leveza), exceto onde shared-layout for essencial (pill) — aí implementar com FLIP manual
- Ícones lucide-react (já instalado)
- Tudo componentizado em src/ui + src/components; estados hover/active/focus/disabled/loading sempre desenhados
