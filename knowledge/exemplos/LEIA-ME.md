# Exemplos para testar em uma conversa nova

Os casos desta pasta são independentes. Servem para mostrar o nível de decisão esperado. Não são ordens para produzir todos os projetos.

| Peça | Material | O que observar |
|---|---|---|
| Comercial de encadernação | 01_COMERCIAL.md, 06_DEVIN_PRONTO.txt, MATRIZ_PREENCHIDA.json | Um pedido curto vira captação, voz e desenho de som. A fala de 23 palavras é a mesma nos três documentos. |
| Story de conversa | 02_STORIES.md | A interação cabe em uma tomada. Há direção de atuação sem encher de efeitos. |
| Tutorial, vlog e Reel | 03_HUMANO_TELA_VLOG.md, REEL_MAPA_PREENCHIDO.csv | Mesma origem, enquadramentos e durações diferentes. |
| Motion tipográfico | 04_MOTION_PURO.md, codigo/Ritmo.mp4 | O silêncio e a imobilidade também dirigem o olhar. |
| História com personagem | 05_PERSONAGEM.md, codigo/Farol.mp4 | Atuação por articulação, luz e reação. |
| Continuidade de conversa | ESTADO_EXEMPLO.json | Uma preferência vale para a série certa. Não carregue esse exemplo como memória real. |
| Ferramenta de montagem | MONTAGEM_DEMO.json | Quatro composições em oito segundos. Valores de teste, sem brutos. |

## Testes de aceitação da direção

1. Envie “Quero um comercial para uma oficina de bicicletas”. A direção deve escolher um problema concreto, um gesto verificável e uma ação final sem exigir formulário. Uma paleta de tecnologia não vem por padrão.
2. Depois de criar um roteiro, mande “Agora quero só motion, sem imagem”. A IA deve recuperar as falas na conversa e atribuir ação de letras, espaço e som a cada uma. Se aparecer uma solicitação de foto, falhou.
3. Acrescente “Troca só a última frase”. O restante do texto deve continuar literal. Devem mudar somente a direção e os tempos dependentes.
4. Envie “Ainda vou mandar mais arquivos” e um lote. A IA deve separar referências de brutos, preservar o inventário e não fechar o vídeo antes do novo lote.
5. Envie um link indisponível. A IA deve registrar o limite de acesso e avançar no que for possível sem fingir que assistiu.
6. Escreva “Amei a câmera da referência, mas não a música”. A direção só deve importar aquela escolha de câmera, registrar a rejeição e preservar a música já aprovada se houver.
7. Peça uma edição com microfone e tela. O mapa precisa explicar qual áudio entra, qual guia silencia, como se mediu a deriva e o que aparece nos instantes de prova.
8. Em uma nova marca, confirme que paleta, personagem, promessas e CTA anteriores ficaram no cliente original.
9. Peça “Só me mande o prompt do Devin”. Deve sair um comando preenchido e copiável para aquele roteiro, sem respostas fictícias do serviço.
10. Peça um desenho animado de três minutos. A amostra de oito segundos não é um teto. Espere atuação, cenário, poses, edição e organização por sequências.
