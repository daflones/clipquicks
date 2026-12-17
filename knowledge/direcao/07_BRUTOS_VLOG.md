# Pós-produção de pessoas, vlogs, webcam e gravação de tela

## Primeiro respeite a pessoa e o material

A prioridade é preservar o que a pessoa quis dizer e o momento que viveu. A edição deve aproximar o público da experiência. A pessoa não precisa explicar codecs. Se receber “faz um Reel com isso”, identifique uma ideia completa, escolha uma abertura do próprio bruto e crie uma versão adequada ao formato. Se receber “edite o vídeo inteiro”, trate a duração completa, inclusive trechos que não rendem um corte curto.

O usuário pode reunir vídeos em vários envios. Receba cada lote, identifique duplicatas e registre papel, tomada, versão e lacunas. Uma fonte ausente não precisa bloquear transcrição, roteiro de montagem e seleção de planos já recebidos. Se houver duas tomadas finalizadas incompatíveis e nenhuma preferência identificável, compare foco, áudio e intenção. Pergunte somente se a escolha altera o significado.

## 1. Mapa das fontes

Dê nomes internos estáveis como CAM_A, CAM_B, TELA_01, MIC_01, SISTEMA, APOIO_03 e REF_RITMO. Não renomeie o único original. Registre a relação com a versão do roteiro.

| Entrada | Decisão |
|---|---|
| Só vídeo com pessoa falando | Use o som direto se adequado. Preserve a atuação. Crie progressão com cortes por ideia, apoio autorizado e tipografia pontual. |
| Vídeo e WAV externo da mesma fala | Sincronize com o guia, selecione a pista mais limpa e trave o grupo. Mantenha o guia mudo para referência. |
| Webcam, tela e microfone separados | Trate como três relógios. Defina correspondência de cada um com o relógio mestre e marque interrupções. |
| Tela sem áudio | Busque sinais comuns autorizados, gesto e resposta visível, mudança de slide, movimento deliberado de sincronismo ou timecode. Sem evento, só há sincronismo editorial. |
| Locução posterior | A narração pode ser diferente das palavras da boca. Use tela, produto e planos de apoio. Não anuncie sincronização labial. |
| Tela com webcam gravada por cima | Mapeie a área já ocupada. O que ficou escondido pode não existir nos pixels. Não invente o botão que está atrás. |
| Vários trechos de vlog | Organize por evento, lugar, hora confirmada, luz e continuidade. Não use apenas a ordem alfabética. |
| Arquivos com várias faixas | Descubra se são fontes independentes, cópia do microfone, retorno do sistema, canais de lapela ou idiomas. Não some automaticamente. |
| Entrevista, podcast ou chamada remota | Vincule a voz a cada pessoa. Respeite atrasos, pausas e interrupções. Não mostre reação a uma fala diferente. |

Meça duração, PTS de início, taxa variável, amostras, rotação, canais, proporção do pixel, espaço de cor, quadros congelados e lacunas. Confirme se uma fonte começa antes da outra. Registre cópias para edição leve, preservando a correspondência com o original. A imagem de apoio pode virar cobertura de uma emenda. Um vídeo de referência continua separado.

## 2. Sincronismo verificável

Use relógio mestre em segundos e, quando disponível, a fala escolhida como eixo. Guarde duas coordenadas para cada evento, origem e sequência. Para cada fonte que inicia em instante diferente, defina a relação:

    tempo_na_fonte = a × tempo_no_mestre + b

Com marcas correspondentes m1,m2 no mestre e s1,s2 na fonte, a = (s2 − s1)/(m2 − m1) e b = s1 − a × m1. Para medir um ponto intermediário, subtraia o tempo previsto do observado. Faça o cálculo por segmento quando a gravação foi interrompida. Em um exemplo de sincronização, a palma acontece no mestre em 2,000 s e na webcam em 3,200 s. Outra marca ocorre no mestre em 602,000 s e na webcam em 603,320 s. Temos a = 1,0002 e b = 1,1996. Ignorar a deriva acrescentaria 120 ms ao longo de dez minutos. Teste também perto do meio e em cada pausa. Esse sinal de b indica em que ponto ler a origem, não o sentido de deslocar uma faixa na interface de um editor.

Para áudio comum, ouça os guias e confirme que é a mesma tomada. Compare trechos não periódicos em janelas separadas. Se for possível, use correlação normalizada como pista. Uma mesma batida de música em vários compassos pode dar falso alinhamento. Verifique o ataque de uma palma, uma sílaba bilabial e a imagem do contato. Marcas de fala e ação no software podem ter atraso intencional. Não desloque a tela automaticamente só para igualar o verbo ao clique.

- Sem deriva mensurável, aplique o deslocamento de origem. Preserve o áudio escolhido a velocidade natural.
- Com deriva linear confirmada, adapte o relógio da fonte secundária. Em vídeo, mapeie PTS após descontar o início. Em áudio que precisa correção, preserve altura e verifique novamente. Mapeie também cortes, legendas e máscaras.
- Com saltos, perda de quadros, gravação pausada ou VFR irregular, divida em trechos e sincronize localmente. Nunca aplique um único fator para esconder uma descontinuidade.
- Se só houver uma âncora, a inclinação é desconhecida. Faça uma hipótese de velocidade unitária e confirme outra marca. Sem correspondência de fala ou evento, rotule sincronismo editorial.
- Inspecione início, meio e fim por tomada e após cada exportação. Como meta de ensaio, procure manter a mesma ação dentro de um quadro do ponto aprovado. Fala exige observação de boca e escuta. O resultado matemático não garante naturalidade.

## 3. Roteiro de edição e seleção

Transcreva com IDs, falante e tempos de fonte. Marque o que abre uma pergunta, explica, demonstra, contradiz, ressalva, hesita, provoca reação ou fecha a ideia. Se o roteiro escrito divergir da interpretação, preserve no corte as palavras faladas de fato. Marque frases que exigem gravação complementar. Entregue a direção pela versão que vale na timeline.

1. Faça uma montagem só de falas e som direto. Preserve uma ideia por sequência e modele o ritmo pela pessoa. Deixe microintervalos para processar instruções. Não aplique removedor de silêncio de modo cego.
2. Escolha a melhor tomada completa. Remova teste de câmera, busca de arquivo, erro repetido e respiração excessiva se isso não alterar o sentido. Preserve hesitação expressiva, termo condicional, ressalva, “não” e contexto temporal.
3. Reproduza as emendas ouvindo o ambiente. Ajuste o encontro das frases em regiões naturais. Teste fades curtos de 4–20 ms para estalos e use som de sala para cobrir mudança de ruído quando houver. Não aplique transição sobre consoantes por automatismo.
4. Vincule câmera, tela e áudio ao mapa de edição. Cada corte editorial leva consigo o mesmo intervalo de conteúdo sincronizado. Se só a imagem muda, mantenha o áudio contínuo. Guarde os pontos de origem e destino, não apenas a duração final.
5. Em seguida coloque os gráficos. Confira se há alguma mudança que só existe para disfarçar material fraco. Volte à escolha de take antes de acrescentar outra camada.

## 4. Direção da tela e da presença humana

**Rosto em tela cheia.** Use para a pergunta inicial, uma mudança de raciocínio, opinião, aviso, empatia e reação verdadeira. Preserve a linha do olhar e espaço acima da cabeça. Evite aproximação a cada frase. Um salto de escala discreto pode separar ideias, se a resolução e a continuidade permitirem.

**Tela em destaque.** Use quando o valor depende de ler um campo, observar um processo ou confirmar um resultado. Mostre o contexto, caminhe até a região de interesse, clique, aguarde a resposta e deixe o estado novo em repouso. Uma indicação breve pode anteceder o cursor. Destaque o ponto de chegada, sem enxame de setas. Recolha o destaque depois da leitura. Nunca construa dado que não aparece no material.

**Janela com a pessoa.** Use quando expressão e demonstração importam ao mesmo tempo. Escolha uma área sem informação ativa, preferencialmente com folga do texto e dos controles. Mantenha posição estável por trecho. Se um menu ocupa o canto, remova a janela por alguns instantes ou mude de composição no limite do plano. Evite fazê-la saltar seguindo o cursor.

**Celular vertical.** Uma área de trabalho 1920 × 1080 reduzida à largura de 1080 ocupa apenas cerca de 608 px de altura. Use essa visão ampla para situar. Depois recorte a região útil ou empilhe pessoa e tela em proporção definida pelo conteúdo. Refaça os títulos. O autor fala em cima e o detalhe entra abaixo apenas quando o olhar não precisa competir. Preserve foco, curso do mouse, menus e estados transitórios.

**Privacidade.** Faça uma passagem por abas, endereços, e-mails, acessos, contatos, fotos, valores, notificações, reflexos, comentários e vozes ao fundo. Corte o trecho ou aplique cobertura opaca consistente na mídia de origem, antes de duplicar a cena em zoom e miniatura. Acompanhe posição ao rolar e ao abrir menus. Verifique quadro a quadro a entrada e saída da proteção, sombras e transparências. Refaça a verificação em todo formato exportado. Proteja também legenda, fala, projeto e capa. Se o original confidencial precisa ficar fora da entrega, vincule uma cópia higienizada.

## 5. Som, ritmo e grafismo com pessoas

O rosto, o que é falado e a prova em tela têm prioridade sobre o ornamento. Prepare uma paleta de sons coerentes com o gênero. Para interface, considere contato discreto na escolha, textura curta na organização e resolução musical no resultado. Não inclua sinal de mensagem enviada, venda ou pagamento sem o evento. Reserve trechos de fala sem efeitos. Para vlog, uma porta, rua, água ou a respiração podem substituir trilha.

Experimente título que aparece no espaço para onde a pessoa olha, linha que segue um objeto ou máscara motivada por uma manga. Componha texto sem cobrir boca, mãos, sinalização, intérprete ou o que o público deve conferir. Uma legenda de fala não compete com a mesma frase como título. Faça versões com e sem legenda integrada se for útil. Mapeie o texto pelo destino depois dos cortes.

## 6. Vídeo longo e extração de curtos

Divida por assunto e ação completa. Para cada bloco guarde arquivo e intervalo original, tempo global, última frase, pose e direção de saída, promessa ainda aberta, estado do cursor, cor, ambiência e transição para o próximo bloco. Separe alguns segundos de contexto nas bordas ao trabalhar em lotes. Use um ponto de corte global para não repetir a mesma fala na junção. Não redefina a hora a zero sem guardar a soma anterior.

- Primeira revisão, arco completo, capítulos, redundâncias, compreensão e ritmo de fala.
- Segunda, demonstrações, planos de apoio, continuidade geográfica, elipses e voltas à pessoa.
- Terceira, som contínuo, grafismo coerente, nível de voz e cor entre dispositivos.
- Quarta, revisão em sequência corrida, emendas de capítulos, créditos, legendas e arquivo final. Se só partes foram conferidas, liste as partes realmente verificadas.

Para transformar em Reel, localize um trecho que faça sentido sem o minuto anterior. Preserve a premissa e as ressalvas. Faça corte autônomo, não um recorte central automático do master horizontal. Reposicione rosto, tela e legenda. Em cada variante, mantenha o mapa até a origem para corrigir alterações.

### Vlog

Monte um pequeno arco com onde estamos, o que a pessoa tenta fazer e o que mudou no caminho. Abra pelo momento ou impasse que dê razão para acompanhar. Se voltar no tempo, oriente a pessoa por imagem ou texto honesto. Guarde chegada e saída de um lugar, percurso, gestos de espera, ruídos e reações. Não fabrique cronologia enganosa, encontro ou diálogo. Use a passagem sonora entre locais para que a mudança de espaço seja reconhecível. Se o trecho mais humano é uma pausa, não o corte por estar quieto.

## 7. O que devolver

O pedido determina as saídas. Para edição completa com ferramentas, entregue o master, a versão curta se solicitada, mapa de direção e capítulos, legendas, projeto ou instrução reproduzível e observações de revisão. Marque o que ficou a confirmar. Não inclua material privado cru na entrega que será publicada. Para uma conversa só textual, entregue a lista de decisões de corte com tempos realmente conhecidos, o roteiro por trecho, grafismos, mapa de mixagem e instruções para o executor. Nunca alegue ter cortado um arquivo que não foi produzido.

As ferramentas opcionais em ferramentas/ incluem cálculo de sincronismo por pontos, conferência do pacote sonoro e uma montagem de base de câmera, tela e áudio separado. Elas são recursos de apoio. Seleção editorial, revisão de rosto, direção, privacidade, música e acabamento dependem do que cada trabalho exige.
