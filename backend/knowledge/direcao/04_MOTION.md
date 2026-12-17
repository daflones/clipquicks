# Animação e composição

## Comece pelos quadros que precisam sobreviver à pausa

Desenhe o quadro inicial, a primeira mudança, a prova e o encerramento em miniatura. Marque com o dedo a área de atenção em cada um. Se o olho atravessa toda a tela só para achar a próxima linha, reposicione um elemento ou planeje um gesto que conduza a passagem. Garanta um contraste dominante por vez. Um quadro vazio pode ser essencial para uma entrada. Um quadro cheio pode funcionar quando a pergunta é achar algo.

Cada camada precisa de uma origem, um pivô, um estado inicial, uma curva, um destino e uma saída. Trave as dimensões do texto antes de animar. Defina se o movimento vai orientar, revelar, comparar, transferir energia, marcar uma consequência, criar humor ou deixar espaço. Remova movimentos sem função. Trate títulos e legendas como objetos distintos.

## Tempo de animação

Os intervalos são de teste para uma composição social a 30 fps. A fala, a física e a direção prevalecem. Para outra taxa, preserve o tempo, calcule as fronteiras e ajuste nos quadros de contato. Uma ação deliberadamente em passos pode manter poses por dois ou três quadros e ainda ser exportada em 30 fps.

| Gesto | Janela inicial de ensaio | Confira |
|---|---|---|
| Antecipar um toque | 2–5 quadros | O recuo torna o impacto claro sem criar um segundo clique? |
| Revelar uma palavra | 6–10 quadros | Acentos entram inteiros e há tempo parado para entender? |
| Deslizar objeto curto | 8–15 quadros | O objeto desacelera antes de esconder o ponto seguinte? |
| Defasar camadas | 2–4 quadros entre relações | A ordem coincide com a leitura, sem alongar a cauda? |
| Oclusão por primeiro plano | 6–18 quadros | A borda viaja na mesma direção em ambos os planos? |
| Abrir o enquadramento | 15–36 quadros | O primeiro detalhe é reconhecível no todo? |
| Transferir foco | 10–24 quadros | O público já sabe por que procurar o segundo plano? |
| Reação humana | Comece pelo tempo da atuação | O corte preserva o instante em que a pessoa entende? |
| Fecho legível | Experimente 1,5–3 s já estabilizado | Cabe uma leitura completa e a cauda de áudio? |

### Curvas reproduzíveis

Use u = limite((f − início) / (fim − início), 0, 1). Para duração nula, corte diretamente. Interpole posição com a + (b − a) × curva(u).

- Linear, u. Serve para velocidade constante, como esteira e relógio. Verifique o salto no início e no fim.
- Suave, 3u² − 2u³. A velocidade começa e termina em zero. Serve para recuo e transferência de atenção.
- Desaceleração cúbica, 1 − (1 − u)³. Rápida no início, lenta na chegada. Útil quando o elemento já estava em movimento fora do quadro.
- Aceleração cúbica, u³. Serve para sair rumo ao próximo gesto. Corte perto do pico para manter energia.
- Assentamento. Um objeto flexível pode ir de escala 0,96 a 1,02 e voltar a 1,00. Desenhe três poses e teste duração. Uma parede, um dado numérico ou uma lente fotográfica não precisam quicar.
- Peso e arrasto. Se o corpo freia, cabelo, tecido ou antena ainda terminam o arco. Atrase a ponta, não o contato da mão. Comprima só o que pode deformar e conserve volume visual.

A velocidade percebida depende de percurso, curva e escala. Para medir avanço por quadro, calcule a distância entre os centros em dois quadros consecutivos. Verifique se a velocidade muda de forma intencional. Para simular exposição por código, amostre o movimento em subquadros ao redor do instante de exibição apenas onde a velocidade pede. Um teste possível é 3 a 5 amostras dentro de 0,35–0,5 quadro. Em material com cor gerida, componha em luz linear e trate alfa corretamente. Mantenha fala escrita e interface de leitura fora do arrasto. Se uma camada cruza um corte, não misture o outro plano por acidente.

## Cinco construções de plano

### A. A prova estava no fundo

1. O detalhe do parafuso ocupa o quadro. A chave termina de girar.
2. Ao som do encaixe, a câmera recua. O parafuso mantém uma trajetória contínua até o canto superior esquerdo do quadro final.
3. Uma luminária aparece. A mão liga o interruptor e a luz revela a sombra projetada.
4. O público entende para que servia a peça. Interrompa o movimento e deixe a sombra atuar. Se o produto for real, filme o efeito real.

### B. A ação atravessa um corte

Último quadro de saída e primeiro de entrada contêm a mesma borda, no mesmo lado, com velocidade e ângulo compatíveis. Troque material ou espaço. Exemplo, a roda do torno entra no centro, o corte a transforma no círculo da mesa posta. Se a âncora saltar, sobreponha as duas imagens em transparência para alinhar elipse, inclinação e contato. Retire a sobreposição antes de exportar.

### C. Texto sob uma janela

Calcule a caixa real dos glifos. Some folga para acentos. Fixe a máscara no destino. Faça o grupo de letras vir de baixo por trás do limite enquanto o áudio inicia a expressão. Trave a linha de base. Ao trocar a frase, encerre a anterior ou use outra região. Teste os quadros em que ambas têm opacidade. Uma frase legível por acidente durante a saída pode introduzir outra mensagem.

### D. O personagem não precisa falar

Trace uma reta de ação e um arco de intenção. Uma luminária percebe um bilhete, inclina a cúpula, experimenta um cone de luz, recua ao ver o reflexo, corrige o ângulo e termina iluminando a palavra certa. Pivôs ficam nas articulações, cabo preserva folga e base não escorrega. Sincronize metal e tecido com os contatos. Componha o texto do bilhete separadamente para manter ortografia.

### E. Várias peças viram uma ideia

Comece por uma peça em escala útil. Insinue outras por oclusão. Abra o conjunto em profundidade. Só depois redistribua em uma grade se for preciso comparar. Mantenha um atributo constante e mude os que importam. Exemplo, o mesmo molde de bolsa em três tecidos. Na volta ao primeiro plano, escolha um tecido e faça sua trama preencher o quadro. Evite transformar todo assunto em cartões de interface.

## Técnicas para movimento físico e gráfico

- **2D desenhado.** Faça poses-chave de contato, passagem e reação. Desenhe intermediárias segundo o arco e o espaçamento. Deixe leitura de silhueta antes de textura.
- **Recorte articulado.** Separe peças em pivôs naturais, dê sobreposição suficiente nas juntas, disponha frente e trás e trave o ponto de apoio. Planeje mãos alternativas para ações de contato.
- **Miniatura e stop motion.** Trave câmera, foco, exposição e luz. Fotografe posições com registro. Use variação de passo para aceleração. Evite tremor arbitrário em texto.
- **3D.** Modele volume, luz, câmera e materiais. Verifique escala física, colisão, sombra, reflexos, recortes e profundidade de campo. Faça render de teste sem material caro. Separe passes de máscara, sombra e profundidade se houver composição.
- **Vídeo gerado.** Trabalhe por planos com ação clara e limites de continuidade. Fixe referência de personagem e ambiente por versão. Gere antes e depois compatíveis. Use uma tomada neutra para ligar variações. Revise mutações e recuse quadros inconsistentes.
- **Bruto filmado.** Acompanhe ponto ou plano quando anexar grafismo. Confira deriva com sobreposição desligada e ligada. Respeite oclusões. A mão que passa à frente deve cobrir o rótulo virtual se ele está atrás.
- **Câmera virtual.** Se houver perspectiva, respeite projeção e paralaxe. Em planos 2D, crie profundidade com desenhos independentes e folga lateral. Não invente lados invisíveis de um produto real.

## Continuidade tipográfica e acessibilidade

Faça dois níveis de montagem se necessário. Na versão com tipografia da fala, a fala ocupa o espaço editorial. Na versão com frases de destaque, uma faixa externa de legendas pode acompanhar integralmente o áudio. Evite legenda automática sobreposta à já gravada na imagem. Quebre por sentido em uma ou duas linhas. Proteja marca, artigo e substantivo, número e unidade. Evite palavra solta no fim. Calcule caracteres visíveis por segundo como alerta de leitura, por exemplo acima de 17 em uma peça curta para adultos. Ajuste ao público e à densidade da imagem. Prefira reescrever e gravar uma frase curta a retirar termos essenciais da legenda. Use símbolos e texto junto com cor para distinguir estados. Evite sequências de flashes e movimentos decorativos que prejudiquem acompanhamento.

## Corte e saída

Corte pela mudança de ideia. Teste uma ponte com o som da próxima cena entrando antes da imagem (corte J) ou o som anterior seguindo sobre a nova (corte L). Preserve a orientação da fonte. Em cena de humor, teste acrescentar uma pausa antes da resposta. Para um loop, compare último e primeiro estados, posição e velocidade inclusive, e evite duplicar o mesmo quadro. Para um encerramento de venda, privilegie o tempo útil da chamada e a cauda da assinatura sobre a volta ao início.
