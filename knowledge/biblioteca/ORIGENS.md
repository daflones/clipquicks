# Caderno de observação • 3 fontes de linguagem

Estes estudos recuperam as análises anteriores feitas no projeto SeekerAI. Aqui entram os registros de técnica, as medições e as decisões transferíveis. Os filmes de terceiros e as locuções de clientes ficam fora do pacote. As anotações permitem estudar o que se observou. Para nova inspeção visual ou auditiva do original, obtenha a mídia.

| ID | Referência | Duração a 30 q/s | Recorte da análise |
|---|---|---|---|
| T | Aula de técnicas de motion | 55,4 s · 1.662 quadros | 17 blocos, 119 fases, incluindo 13 técnicas nomeadas |
| A | Making of de uma animação da Luzia | 46,7 s · 1.401 quadros | 21 blocos. Diferenciar editor e prévia central. |
| B | Comparação de animações em duas faixas | 15 s · 450 quadros | 21 blocos. Separar o que acontece em cima e embaixo. |

## Como ler os dados

QUADROS.csv tem uma linha por quadro, separador ponto e vírgula, decimal com vírgula. Os blocos nesta ficha incluem os dois extremos. Os projetos de produção usam saída exclusiva. O tempo começa em zero. A coluna de observação descreve a fase a que pertence o quadro e pode se repetir. Existem 3.513 medições indexadas, 59 blocos e 161 trechos anotados. A análise semântica foi agrupada por trechos.

A prévia RGB de 144 × 256 foi comparada com o quadro anterior. A diferença de cada pixel é a média das distâncias absolutas nos três canais de 0 a 255. Delta é a média sobre a área. Percentual é a fração da área cuja diferença passa de 12. O primeiro quadro não tem anterior. Um zero de inicialização nessa linha não prova imobilidade. Campos vazios indicam ausência da medida.

T mede o percentual no quadro todo. A e B medem percentuais e diferenças em duas zonas. Coordenadas [x0,y0,x1,y1) no raster da prévia. Em A, Z1 [32,95,94,129) e Z2 [8,144,138,164). Em B, Z1 [7,46,137,120) e Z2 [7,149,137,222). Em A e B a última coluna indica um quadro de estudo na montagem do Reel 11, inclusive em situações nas quais o efeito foi descartado. Não confunda esse índice com o tempo da referência.

Pico de diferença pode ser troca de cor, passagem de objeto, corte ou movimento da própria captação. Consulte a fase e os vizinhos. Para aplicar, escreva o que deve ficar legível, qual objeto se transforma e onde acaba a transição. A cor e o texto da marca anterior não fazem parte da técnica.

## T • Aula de técnicas

| Quadros | Amostra | Bloco | Leitura da referência |
|---|---|---|---|
| 0–134 | 53 | Abertura | O recuo transforma um ponto isolado em parte de uma linha do tempo. Um contorno chama a atenção para uma palavra da legenda. |
| 135–253 | 179 | Easing | O ponto branco quase não anda nas extremidades da curva. Em quatro quadros, desloca-se cerca de 1 px entre Q160 e Q164, 18 px entre Q176 e Q180 e menos de 1 px entre Q196 e Q200. Medidas na prévia de 144 px de largura. |
| 254–348 | 308 | Motion blur | Na demonstração, o ícone se alonga no sentido do deslocamento. Em Q308 o painel indica 2.428 px/s. Em Q319 indica 0 px/s e a forma está nítida. Os valores são do gráfico do autor. |
| 349–493 | 463 | Pullback | Primeiro vemos uma barra do gráfico em detalhe. O recuo mais claro ocorre em torno de Q443–472. Quando o painel inteiro aparece, a barra é a última da série, à direita. O motivo muda de escala e de posição. |
| 494–626 | 558 | Parallax | Três fileiras deslizam para a esquerda em velocidades diferentes. De Q540 a Q546, a fileira de cima anda cerca de 1 px, a central 4 px e a de baixo 11 px na prévia reduzida. |
| 627–680 | 658 | Passagem de bloco | O título das transições cresce até preencher a tela de verde. De Q660 a Q668 há nove quadros verdes consecutivos. O campo se recolhe até virar um círculo. |
| 681–760 | 714 | Match cut | Entre Q714 e Q715, o enquadramento de gravação dá lugar a um interruptor. Nas duas imagens inspecionadas a 360 × 640, o disco verde ocupa a mesma área de 80 × 80 px, de x 140 a 219 e y 173 a 252. O botão só desliza mais tarde. |
| 761–850 | 815 | Track matte | Na palavra MATTE, a silhueta das letras fica fixa. O conteúdo que passa por dentro delas se move da direita para a esquerda. |
| 851–919 | 891 | Wipe | Duas listas mantêm as mesmas linhas enquanto a segunda empurra a primeira da direita para a esquerda. A travessia ocorre aproximadamente em Q883–900, com maior mudança perto de Q891. |
| 920–1008 | 975 | Glitch | O cartão alterna blocos deslocados com quadros íntegros. As faixas surgem em Q955. A nova composição volta a ficar nítida em Q992. |
| 1009–1119 | 1031 | Mask reveal | Duas linhas de base se desenham. Em Q1031 a primeira palavra emerge. A segunda começa por volta de Q1038–1039. O texto se desloca por trás de um limite fixo e termina inteiro. |
| 1120–1235 | 1184 | Split text | O cursor passa pela forma de onda e acende cada palavra em instantes diferentes. As marcações visuais se aproximam em palavras curtas. As anteriores ficam visíveis em cinza. |
| 1236–1316 | 1280 | Grain | O autor apresenta uma área em degradê com textura e explica o grão. A compressão e o tamanho do vídeo limitam qualquer estimativa da intensidade original. |
| 1317–1368 | 1343 | Glow | Três rótulos ficam lado a lado. O brilho verde se concentra no elemento central. A hierarquia depende de os vizinhos continuarem discretos. |
| 1369–1432 | 1411 | Som e movimento | Uma terceira camada, a forma de onda, se soma ao grão e ao botão iluminado. No áudio do clipe, acentos breves e sons de passagem pontuam os gestos. |
| 1433–1524 | 1500 | Síntese | O tutorial reúne os treze recursos em pequenos rótulos. A frase de conclusão aparece abaixo e recebe o foco. |
| 1525–1661 | 1594 | Encerramento | O símbolo de salvar aparece primeiro. O convite e o balão de comentário entram em sequência. A última tela permanece ativa com um movimento pequeno nos três pontos. |

## A • Uma situação contada por objetos

| Quadros | Amostra | Bloco | Leitura da referência |
|---|---|---|---|
| 0–21 | 11 | O palco antes da ação | Um monitor filmado ocupa o centro. A chamada no alto permanece fixa enquanto a área de edição escura começa vazia. |
| 22–92 | 38 | Montagem acelerada | O editor salta do escuro para a composição pronta. Piscam trechos, a linha do tempo ganha blocos e há sons rápidos de digitação. |
| 93–182 | 143 | Prévia em sequência | Azul, celular, cartões inclinados e tela final aparecem em cortes muito curtos durante a montagem. Um toque encerra a sequência. |
| 183–290 | 261 | Uma fatura vira personagem | O campo azul limpa a tela. Recibo, valor e personagem de papel se dividem em duas áreas. O número cresce e toma a hierarquia. |
| 291–351 | 319 | Relógio e contexto | Na virada para fundo claro, o relógio ganha um lado. Texto e cartões pequenos completam o outro. A cena dá contexto ao valor da conta. |
| 352–427 | 391 | O detalhe que explica | Uma passagem lateral troca os lados do objeto e da frase. O chuveiro traz um indicador de modo. É a informação pequena que explica o problema. |
| 428–485 | 472 | Pausa visual no indicador | A TV entra à esquerda, com foco no detalhe vermelho de espera. A palavra destacada em azul termina a frase à direita. |
| 486–564 | 545 | Troca de eixo e relógio | O ar-condicionado ocupa a direita. Um pequeno relógio na esquerda complementa a frase. A animação troca o protagonista sem reconstruir tudo. |
| 565–640 | 610 | Texto com um só objeto | A tomada e o carregador dominam o lado esquerdo. A composição recua e dá espaço à conclusão no lado oposto. |
| 641–741 | 704 | Acúmulo até a conclusão | O novo personagem entra de capa. Algarismos ampliados e uma evolução em barras resumem as situações anteriores. |
| 742–799 | 788 | Entrada da solução | O azul substitui de uma vez a lista de problemas. Uma frase se completa até aparecer o nome do produto em alto contraste. |
| 800–847 | 835 | Ação no celular | Um único telefone recebe uma conta na área de captura. O texto externo acompanha o que acontece na tela. |
| 848–904 | 890 | Mesma moldura, novo estado | A tela do celular se transforma em resultado. O objeto mantém posição e um personagem retorna ao lado. |
| 905–923 | 913 | Primeiro acento de texto | “Achou.” surge em fundo azul. Três pontos pequenos marcam o andamento da sequência. |
| 924–941 | 928 | Inversão de contraste | “Apagou.” usa a mesma posição, com a tela escura por um intervalo curto. Mantém o olhar no mesmo lugar. |
| 942–971 | 960 | Fecho tipográfico | Uma faixa clara atravessa a palavra final e deixa “Economizou.” recortado em azul. O último termo dura mais. |
| 972–1044 | 1025 | Reunião dos personagens | O fundo claro volta. Os objetos reaparecem juntos à direita e a marca organiza a conclusão à esquerda. |
| 1045–1102 | 1078 | Revelação do exemplo | A frase passa a explicar que o aplicativo apresentado é fictício. O grupo visual permanece no enquadramento. |
| 1103–1211 | 1177 | Cartões em profundidade | A cena fica escura. Cartões inclinados, com diferenças de escala, relembram o vídeo. Um elemento de onda acompanha a menção à voz. |
| 1212–1341 | 1308 | Um objetivo no fim | À esquerda acumulam-se comentários. À direita, a palavra de resposta ganha uma cápsula azul. A fala pede um comentário. |
| 1342–1400 | 1382 | Saída do editor | Uma janela de exportação aparece por cima do anúncio. É parte da gravação do monitor. |

## B • Relação entre ritmo e forma

| Quadros | Amostra | Bloco | Leitura da referência |
|---|---|---|---|
| 0–18 | 11 | Um ponto organiza o olhar | Acima, a roseta azul gira em volta da esfera laranja. Abaixo, um ponto ganha espaço numa área clara. A trilha acompanha com ataques breves. |
| 19–50 | 39 | A forma se torna letra | No alto, as letras se alinham e o ponto ocupa o miolo do O em PULSO. Embaixo, a bola quica com guias e uma curva de trajetória. |
| 51–58 | 56 | Cor que cobre a tela | O azul e o branco cedem ao laranja quando o ponto ocupa o enquadramento. No painel inferior a bolinha se comprime junto ao eixo. |
| 59–74 | 70 | Objeto e volume | Acima, um laço cromado se organiza em volta da esfera. Embaixo, o fundo azul recebe “CADA” em corpo grande. |
| 75–89 | 84 | Tipografia no pulso | Na faixa inferior, o contraste troca para “FRAME” em campo cítrico, com variação no desenho da última letra. A esfera superior segue no centro da forma. |
| 90–112 | 104 | Conclusão na mesma linha | “CONTA.” fecha a sequência inferior e o ponto azul se desprende da frase. O laço superior segue mudando de ângulo. |
| 113–128 | 121 | Olho e pivô | Na faixa superior, o miolo se transforma em pupila de olho gráfico, com lampejo. O ponto inferior se isola antes da multiplicação. |
| 129–164 | 150 | Letras em módulos | RITMO ocupa células com padrões distintos. Abaixo, bolinhas azuis dão lugar a quadrados cor-de-rosa numa onda que atravessa a grade. |
| 165–181 | 176 | Aproximação de textura | O alto corta para o rótulo da lata em macro. O enquadramento mostra parte da impressão e a superfície do produto. Embaixo, a malha se recombina. |
| 182–214 | 202 | Recuo que revela o produto | A lata se afasta até ficar reconhecível. A malha inferior se transforma em uma superfície ondulada de pontos azuis e brancos. |
| 215–252 | 230 | Uma família de variações | As três latas aparecem em cores diferentes e giram de forma coordenada. Embaixo, a malha começa a se curvar. |
| 253–284 | 275 | Partículas como superfície | Acima, a imagem vira uma onda de partículas de cor. Na faixa inferior, o campo se fecha num anel de pontos em perspectiva. |
| 285–299 | 290 | Túnel gráfico | A abertura inferior se converte em quadrados concêntricos. Em cima, o movimento luminoso continua sem corte brusco. |
| 300–314 | 308 | Dados em ritmo rápido | Embaixo, números e colunas chegam em sequência. No alto, os pontos luminosos descrevem uma curva fechada. |
| 315–329 | 322 | Elasticidade controlada | Uma palavra em campo amarelo-esverdeado se comprime e estica na faixa inferior. A curva de luz superior muda de contorno. |
| 330–344 | 337 | Troca de material e escala | O laço luminoso se converte em uma fita tipográfica. No painel inferior, um produto de interface é exibido por poucos quadros. |
| 345–359 | 353 | Profundidade com tipografia | Na faixa superior as fitas impressas atravessam a câmera. Embaixo, pequenos fragmentos coloridos deixam o centro vazio. |
| 360–387 | 381 | Retorno ao ponto | A palavra MOTION passa em perspectiva sobre o cilindro. No outro painel, a explosão cede lugar de novo a um ponto azul e um traço. |
| 388–409 | 402 | Forma e assinatura | No alto a fita termina numa roseta. Abaixo o ponto percorre uma pequena curva e a marca entra ao lado. |
| 410–441 | 429 | Pausa para reconhecer | As duas marcas estão resolvidas, acompanhadas de pequenas informações. Há uma redução forte no movimento. |
| 442–449 | 447 | Retorno ao começo | A roseta azul reaparece no alto e a assinatura inferior perde opacidade. A passagem prepara a repetição do vídeo. |

## Duas aplicações já produzidas

### Reel 10 • uma pergunta concreta

“Que horas abre no domingo?” organiza os 36,1 segundos. Uma xícara conecta o perfil à página. O post recebe 51 quadros para ser lido. A procura justifica a pergunta “Achou?”. O quadro seguinte responde com o horário. O movimento é determinado pela informação que a pessoa está tentando encontrar. Para um tutorial, faça o equivalente com o campo que resolve uma dúvida, aponte, espere e só então mude de plano.

### Reel 11 • duas entregas para o mesmo estabelecimento

Em 28,6 segundos, a pizza introduz a oportunidade. O círculo vira marcador no mapa. As informações do estabelecimento e seu perfil embasam o kit de marca. O mesmo tom de vermelho reaparece no site e nas três composições de post. Site e pacote mensal se separam no enquadramento da proposta. O botão “Saiba mais” já está inteiro no quadro 765, aos 25,50 s. A palavra “Saiba” vem aos 25,90 s e a assinatura sonora aos 26,80 s. O plano termina aos 28,60 s. A fala encontra a ação visível e a pessoa tem tempo para decidir.

Ao transferir essa direção para um ateliê, a matéria pode ser papel. Para um vlog, o som de uma porta pode unir dois lugares. Num filme sem imagem, o círculo pode ser um ponto de interrogação que se desloca para pontuar a resposta. A referência informa uma relação, e o cliente fornece a linguagem.
