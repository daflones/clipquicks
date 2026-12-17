# Animação de personagens por código

## Antes de abrir o editor

A frase de projeto define o desejo da personagem e a ação observável. “Uma luminária quer ajudar uma semente a crescer.” Desejo vira verbo, verbo vira pose, pose vira tempo. Decida se a ação funciona por silhueta, pela expressão ou por contato com outra coisa. Desenhe uma pose inicial, uma antecipação, a ação central e a reação. Dê um sinal de que o estado mudou no fim. A pessoa que assiste deve conseguir recontar a ação com o som desligado.

Se o pedido exige motion puro de letras e formas, ative esse caminho direto. Um personagem aparece apenas quando combina com a direção pedida. Faça criações autorais. Use materiais de terceiros e aparências pessoais conforme as permissões e regras do ambiente. Separe uma pessoa filmada de uma personagem criada para atuar.

## Ficha para a direção

- Defina ID, papel, desejo, dificuldade, gesto reconhecível, aspecto físico e objeto que muda. Um detalhe visual e uma ação identificam a personagem melhor que uma frase de adjetivos.
- Descreva altura em unidades de cabeça, vista frontal, perfil e três quartos, distribuição de massa, forma negativa entre membros, pivôs, expressão neutra e amplitude. Fixe cores por material e lado da luz. Registre as alterações do figurino.
- Para cenário, estabeleça piso, horizonte, luz, entradas, saídas, eixo de olhar, obstáculos, escala relativa, plano para contato com sombra e área sem informação para a fala escrita. Desenhe a geografia antes do close.
- Relacione cada ação ao roteiro. Troque “olha curioso” por “para ao ouvir o ruído, desloca primeiro as pupilas, gira a cabeça, transfere peso para a ponta dos pés e segura”. Decida quanto tempo separa esses gestos.
- Se for uma série, registre no modelo de continuidade a pose de saída, o estado dos objetos e a ação por terminar. Salve controles e ativos editáveis por ID. Um salto temporal pode ser anunciado por luz ou cenário.

## Projeto de movimento

1. Crie uma função que receba tempo ou quadro e estado do roteiro. Com a mesma entrada ela deve reproduzir o mesmo resultado. Gere ruído com semente fixa. Evite temporizadores do navegador, fontes remotas frágeis e depender de quantos quadros foram vistos antes.
2. Hierarquia sugerida para corpo humano estilizado — mundo, raiz no piso, pelve, tórax, pescoço, cabeça, face. Ombros se vinculam ao tórax. Pernas se vinculam à pelve. Desenhe perto e longe em grupos separados. Considere oclusões quando a mão cruza um objeto.
3. Para dois segmentos de comprimentos L1 e L2 entre raiz P e alvo Q, calcule d = distância(P,Q). Limite o alcance entre |L1−L2| + epsilon e L1 + L2 − epsilon movendo o alvo ou a raiz. Com u = (Q−P)/d e v perpendicular, a projeção é h = (L1² − L2² + d²)/(2d). A articulação fica em P + h×u ± raiz(L1²−h²)×v. Escolha o lado coerente e mantenha-o. Ao coincidir raiz e alvo, use a orientação válida anterior ou uma direção neutra. A amostra Farol usa duas barras iguais e alvos sempre alcançáveis.
4. Caminhada exige apoio. Trave a planta do pé em coordenada do mundo durante o contato. Conduza o quadril acima do apoio, levante o calcanhar antes da ponta, faça a passagem e só então o novo contato. Confira os pés no fundo em movimento. Mãos que carregam peso precisam de antecipação, tensão e reação depois de soltar. Projete sombra sob o apoio, com suavidade que muda com a altura.
5. Bloqueie poses sem interpolação. Revise a linha de ação e a leitura. Depois defina arco e espaçamento. Massa pesada pede mais tempo para acelerar e frear. A ponta de um tecido responde depois do ombro. Evite aplicar mola idêntica a todas as partes. Se simular, use passo fixo e salve o estado por trecho ou calcule trajetórias antes de renderizar fora de ordem.
6. Para fala, trabalhe com a voz final. Marque fechamentos de M, B e P, abertura das vogais, lábio inferior no F e V e repouso em pausas. Faça transições curtas entre visemas e ajuste a antecipação vendo a boca em velocidade normal. Uma sílaba acentuada pode conduzir o gesto. Reduza o movimento quando a emoção pedir contenção.
7. Para câmera, escolha o referencial. Se o personagem atravessa uma porta, mantenha visível a relação entre personagem e maçaneta até o contato. Só depois corte para o outro lado. No 3D, use geometria, câmera, luz, rig e contato de verdade. Para objetos com volume, anime rotação, sombras e reflexos coerentes em todas as vistas.
8. Para um episódio longo, separe atos em sequências e cenas de duração ditada pela fala e ação. Bloqueie vozes e animatic de todo o arco antes de detalhar. Renderize trechos com margens e nomes versionados. Corte as margens na montagem. Preserve um único relógio de som. Verifique a passagem da última pose para a primeira da próxima cena a cada junção.

## O que entregar

Acompanhando o filme, devolva o roteiro de ações, folha de poses ou quadros-chave, modelo de continuidade, código-fonte, lista de dependências, instruções de render e mapa das regiões que o usuário pode alterar. Confirme a ausência de recursos privados no pacote. O roteiro pode pedir apenas o plano de execução. Nesse caso, não exija render.

## Exemplo executável

Farol.mp4 e Ritmo.mp4 são filmes verticais de oito segundos, 720 × 1280, 240 quadros a 30 q/s. Os gestos, a música e os efeitos dos dois saem de codigo/filmes.py. A primeira amostra conta uma história com objetos, e a segunda encena uma frase exclusivamente com linguagem gráfica. Os dois funcionam offline para reprodução. Consulte também exemplos/04_MOTION_PURO.md e exemplos/05_PERSONAGEM.md.

Para renderizar cópias editadas, num terminal Linux ou WSL com Python 3.10+, NumPy, Pycairo, Fontconfig, FFmpeg com libx264 e AAC, entre na pasta codigo. Use um ambiente com a biblioteca cairo instalada. O nome do pacote Python é pycairo e o módulo é cairo. Em Debian ou Ubuntu com os pacotes do sistema, use /usr/bin/python3 se o Python padrão não enxergar esses módulos. Em outros sistemas instale a fonte da pasta fontes no sistema para replicar a tipografia. A versão testada é Linux em arquitetura little-endian. A fonte Space Grotesk vem com a licença em fontes/OFL.txt.

    python3 filmes.py farol --largura 720 --saida teste_luz.mp4
    python3 filmes.py ritmo --largura 1080 --saida teste_tipo.mp4

Escolha um nome novo em cada render. As opções de largura são 360, 540, 720 e 1080. A tela virtual é 720 × 1280. O desenho muda de escala mantendo os pivôs. Para refazer uma cena troque em conjunto as funções de cena, trilha e duração em render. As funções sm e out controlam o espaçamento, corpo isola transformações, tipo desenha letras. A função quadro gera uma imagem isolada para verificar a pose. A música é sintetizada. Uma locução real deve ganhar sua própria pista alinhada. Reescreva as deixas pela gravação ao inseri-la.

Para usar React/Remotion, traduza o relógio para o quadro corrente, calcule os estados como funções puras e agrupe cada objeto em SVG com transformação local. No Blender, vincule os controladores aos ossos, use restrições de apoio e configure câmera, materiais e luzes. Em um editor por camadas, agrupe por parentesco, fixe os pontos de ancoragem e leve as curvas para os keyframes. Esses caminhos são alternativas de produção. O código incluído é Python e Cairo.
