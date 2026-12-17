"""Motor de áudio do estúdio ClipQuick (sidecar).

Subprocesso chamado pelo backend Node. Regras herdadas do kit de produção:
- a locução medida governa todos os tempos (amostras, não estimativas);
- toda chamada paga passa pelo ledger pedido.json antes de sair;
- a entrega é verificável: stems, manifesto sha256, relatório honesto.
"""
