# Linguagem codexrui.com — referência de acabamento (dez/2026)
Componentes pagos — NÃO copiar código; absorver a linguagem e implementar do zero.

## Filosofia central
"Beautifully crafted components. Every state, every animation, every detail is already done."
"Mostly plain HTML/CSS — quase zero JS, site não pesa nada" → priorizar **CSS para animar**, JS só para lógica.

## Best-sellers e o que ensinam
### Glassy Dashboard v2/v5/v7 (best-seller absoluto)
- 13 páginas sobre **foto real com blur de verdade** atrás dos painéis
- Painéis frosted-glass com chart de P&L, atividade recente, balances — densidade de informação real
- Aplicável: dashboard do ClipQuick sobre gradiente orgânico/textura sutil, não sobre cor chapada

### Glassy Navigation Tabs v5/v7/v10/v20
- **Onda neon que VOA** até a aba ativa; lamp que acende sobre a aba; notch que desliza com mola na borda
- Indicador não é retângulo: é energia/luz que se move
- Aplicável: stepper de cadência do editor + tabs de seções

### Apple Style Navbar (popular + best-seller)
- Links **incham como o Dock do macOS** conforme proximidade do cursor
- Search abre com spring; luz segue o cursor ao longo da borda; barra afina ao rolar
- Aplicável: navbar da landing que afina no scroll

### Sidebar v11 / AI Sidebar
- Sidebar com estados animados de IA; itens com indicadores vivos

### Switch Button / Upload Button v2 / Animated Search Bar
- Switch com física; upload com progresso animado; search que expande animado
- Aplicável: busca da biblioteca de vozes expande ao focar

### OTP v2 — caixas que se fundem em uma e tick se desenha
- Lição: confirmação visual desenhada, não apenas estado binário

## Padrões de vidro extraídos
- Frosted glass REAL: `backdrop-filter: blur() saturate()` sobre fundo visualmente interessante
- Highlight interno top: `inset 0 1px 0 rgba(255,255,255,0.05~0.1)`
- Borda fina clara `rgba(255,255,255,0.08~0.12)`, raio 12–16px
- Sombras profundas mas suaves: `0 8px 32px rgba(0,0,0,0.4)`
- Elementos ativos ganham glow colorido suave (nunca neon agressivo)
- Movimento com mola: overshoot leve (spring), nunca linear
