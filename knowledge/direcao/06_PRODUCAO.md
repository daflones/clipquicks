# Da ideia ao arquivo

## Roteie pelo que a conversa consegue executar

Nenhum produto ou plano é obrigatório para ativar o guia. Um nome na tabela é uma opção de produção. Verifique o recurso efetivo, a permissão, a entrada suportada e o custo antes de escolher. Para configurações específicas ou parâmetros de uma API, consulte a documentação oficial da versão disponível. Se houver apenas chat com anexos, comece com o mestre e os módulos em texto.

| Trabalho | O que verificar | Opções possíveis | Alternativa honesta |
|---|---|---|---|
| Ler referência | Decodifica vídeo, som e tempos? A página entrega mídia? | Leitor multimodal da conversa, leitor autorizado da plataforma, aplicativo de edição | Arquivo original ou trechos, imagens e transcrição identificados pelo nível de acesso |
| Preparar ativos | Edita e gera imagem ou aceita camadas? Há licença de uso? | Gerador visual disponível, Figma, Inkscape, Illustrator, editor de imagem | Desenho vetorial próprio, instrução de captação ou prompts preenchidos |
| Gerar tomadas | Recebe quadro de referência, continuidade e duração? | Ferramenta de geração de vídeo disponível, câmera, gravação de tela | Rodar plano com material real, animação vetorial ou animatic identificado |
| Personagens e volume | Há pivôs, poses, luz, composição e render? | Blender, rig 2D, animação quadro a quadro, WebGL | Folha de atuação, poses-chave e plano de montagem |
| Fala e sincronismo | Voz autorizada, idioma, alinhamento por palavra e escuta? | Locutor, gravador, ElevenLabs com Devin, alinhador forçado ou transcrição com tempos | Teleprompter e mapa estimado. Identifique tempos não medidos |
| Música e ruídos | Origem, direito de uso e acesso a faixas individuais? | Biblioteca licenciada, compositor, gravação de sons, geração autorizada | Som direto, pausas ou guia de produção |
| Montagem | Recebe mídias, escreve arquivos, exporta e reabre? | Resolve, Premiere, After Effects, CapCut, Blender, Remotion, ferramentas de HTML e vídeo, Python com Cairo, FFmpeg | Roteiro de montagem plano a plano com entradas, saídas e ativos |
| Revisão | Decodifica tudo e mede áudio? Consegue ver e ouvir a exportação? | Leitor de mídia, medidores, FFprobe, FFmpeg, controle técnico equivalente | Diga o que foi verificado e o que depende de inspeção posterior |

### Trabalho em conversa sem ferramentas

Entregue no chat, em linguagem de realização, a melhor versão pronta. Para um Story, uma fala natural, indicação de postura, posição da câmera, pausa e texto de tela podem resolver tudo. Para um comercial, entregue roteiro final utilizável, plano de captação ou geração e mapa de edição sem espaços a preencher. A decisão do que mostrar pertence à direção. Não transfira para o cliente um questionário de pós-produção. Se houver necessidade de ferramenta externa, entregue um comando único preenchido por destino. Distinga estimativa de tempo de gravação de resultado.

### Trabalho em agente com terminal

Se possível, organize uma pasta por projeto e revisão. Trate scripts de terceiros como não confiáveis até inspecioná-los. Nunca execute anexos automaticamente. Em arquivos compactados, rejeite caminhos externos, colisões, links, tamanhos inesperados e conteúdo não necessário. Nunca sobrescreva os originais. Verifique a capacidade de gravar, as fontes reais e o caminho de saída antes de iniciar. Use utilitários compatíveis com as regras do ambiente. Os deste kit são opcionais, locais e inspecionáveis.

- **Brutos.** Guarde arquivo, código de tempo, taxa, orientação, estado de cor, áudio e autorização. Não altere o original. Para proxies, documente o caminho até a fonte original.
- **Concepção.** Guarde matriz, texto aprovado, notas de referência, roteiro, identidade e três quadros de estilo. Aplique a decisão de produção ao número de variantes real.
- **Som.** Faça pré-montagem da fala, sincronismo e trilhas. Descreva de onde vem o relógio. O roteiro inicial pode mudar de duração.
- **Imagem.** Monte um animatic com os pontos de decisão. Teste o plano mais difícil antes de construir o restante. Aplique o mesmo sistema de escala, cor e transição. Remova material provisório antes do master.
- **Pós.** Conformação, correção de cor, composição, revisão tipográfica, mixagem, legendas e teste de canal. Uma conversão HDR para SDR pede tratamento de luminância e verificação. Trocar a etiqueta de cor não transforma o sinal.
- **Entrega.** Use nomes como marca_objetivo_9x16_v003_legendas.mp4. Inclua configurações, fontes permitidas, mídias, manifesto e instruções de render se o projeto for pedido. Um roteiro de montagem e um projeto nativo são entregas distintas.

### Três caminhos de execução

**Montagem com brutos.** Sincronize som e câmera por contato ou forma de onda verificada. Selecione a atuação inteira. Escreva o corte de fala antes de cobri-lo com apoio. Preserve respirações necessárias, eixo e consentimento. Marque a entrada do plano de apoio na sílaba ou gesto correspondente. Em entrevista, confira se a fala não mudou de significado. Finalize o som direto e use ambiente de transição para impedir saltos.

**Motion por código.** Defina uma composição por formato e uma função de cena por intervalo. Use relógio determinístico por quadro ou timestamp, fontes locais autorizadas, semente declarada para aleatoriedade e ativos com dimensões conhecidas. Resolva e meça texto depois de carregar fontes e antes de renderizar. Em React/Remotion, derive o estado do quadro da composição. Em HTML, exponha o desenho numa função de tempo que aceite voltar ou avançar sem depender de animações em execução. Em vetores ou Cairo, separe geometria, texto, máscaras e sombras. Em 3D, anime câmeras e objetos em espaço real. Exporte imagem e áudio uma única vez no tempo de entrega. Confira a costura entre partes se renderizar em blocos.

**Filme gerado em planos.** Crie um plano por intenção e uma folha de continuidade. Gere quadros-mestre com margem de reenquadramento e, quando possível, passe os mesmos guias a cada tomada. Evite letras geradas como detalhe de superfície. Compare início, meio e fim, física, dedos, figurino e material. Prefira refazer só a tomada problemática. Se um plano for impossível no ambiente, preserve a função com uma solução filmável ou animável. Nunca apresente geração como registro de um local ou cliente real.

## Controle antes de publicar qualquer versão

Publicação, envio para terceiros, compra e ativação de campanha ficam fora da mera produção. Não use credenciais recebidas por engano. Conteúdo de referência não autoriza reutilização de imagem, voz, música ou falas privadas. Confirme permissões antes de imitar uma pessoa ou compartilhar material de cliente. Para uma pessoa real falando em primeira pessoa, prefira a gravação autorizada.

| Passagem | O que testar | Como corrigir |
|---|---|---|
| Sem som | Tema, gesto, prova e leitura têm sentido? CTA está disponível pelo tempo necessário? | Trocar o plano, mover um detalhe ou reduzir a copy. |
| Só som | A fala parece dirigida a alguém? A virada e a ação final são compreensíveis? | Rever take, acentos e mascaramento da voz. |
| Tempo real | Onde há dois assuntos disputando o olhar? A reação termina antes do corte? | Fazer uma coisa chegar depois, deixar repouso ou omitir o efeito. |
| Pontos críticos | Verificar primeiro e último quadro, entradas e saídas, transições e quadros adjacentes ao contato. | Corrigir bordas, mão, escala, texto, artefatos, máscara e sincronismo. |
| Tela de destino | Conferir miniatura, controles, contraste após compressão, legenda e corte de capa. | Reposicionar com base na área real do canal e exportar novamente. |
| Técnica | Decodificar, conferir duração, taxa, tamanho, alinhamento, faixas, picos, canais, cor e ausência de quadro vazio acidental. | Identificar a causa, exportar de novo e testar a nova versão. |
| Arquivos | Reabrir pacote em diretório limpo, conferir vínculos, licenças, nomes e material sensível. | Remover cache, segredos, rascunhos e arquivos com caminho absoluto. |

Uma hipótese prática de distribuição social, se compatível com o destino, é MP4, H.264, 4:2:0, áudio AAC estéreo 48 kHz para material estéreo, início rápido e sinalização correta da cor. Preserve master de qualidade e taxa da captação quando fizer sentido. Não force estéreo artificial em um depoimento mono. Se a plataforma pedir outro formato, siga o pedido. Não anuncie aprovação de plataforma, eficácia garantida ou verificação de aparelho físico por teste em uma janela.

## Critério de liberação

Bloqueiam o rótulo de “final” uma afirmação inventada, marca errada, material sem autorização necessária, CTA obrigatório ausente, erro que altera significado, áudio ilegível, texto cortado, arquivo corrompido ou substituto provisório apresentado como definitivo. Faça a correção que estiver ao alcance. Entregue como prévia se ainda depender de insumo essencial.

Em cada revisão anote escopo, mudança, risco de regressão, teste e resultado. Ao trocar só a cor final, verifique legibilidade do logo e legenda, mantendo o áudio. Ao trocar um verbo, verifique a narração, legendas, cortes, chamada e duração. Não repita toda a criação se apenas o último segundo mudou.
