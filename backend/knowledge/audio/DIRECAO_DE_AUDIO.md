# Direção de áudio do estúdio — padrão de produção

Destilado do kit de produção sonora. O som nasce da fala medida, nunca de uma grade fixa.

## Regra de ouro

A locução real governa todos os tempos. Nenhum tempo estimado substitui medição:
palavras têm `sample_in`/`sample_out` e `frame_in`/`frame_out` a 30 fps (1.600 amostras
por quadro a 48 kHz). Nunca distribua palavras uniformemente nem comprima sílabas
para caber numa duração-alvo.

## plano_de_deixas.json — o contrato de sincronização

- `canonical_tokens`: lista de palavras do roteiro, na ordem exata da fala. É a
  referência de conferência lexical de qualquer alinhamento.
- `scenes[]`: cenas delimitadas por **índice de palavra** (`first`/`last`), nunca
  por segundos soltos. Campos: `id`, `purpose`, `first`, `last`.
- `cues[]`: eventos ancorados em palavra exata:
  - `id`, `script_word_index`, `anchor` (palavra exata do roteiro),
    `sfx` (id do efeito ou null), `action`, `contact_offset_ms`.
  - `contact_offset_ms` > 0 = contato depois do início da deixa; < 0 = antecipa.
  - O ponto de contato sonoro do efeito é compensado amostra a amostra:
    o ataque desenhado do efeito cai exatamente na marca, não o início do arquivo.
- `subtitles[]`: agrupamento de palavras para legenda (`first`, `last`, `text`).
- `pauses[]`: pausas acústicas > 130 ms detectadas na locução medida.

## Guarda de custo (ledger)

Toda chamada paga é registrada em `<job>/originais/<nome>.pedido.json` **antes** de
chamar o provedor, com sha256 do pedido. Se o pedido mudou ou a chamada anterior
ficou ambígua, o sistema recusa refazer sem conferência — nunca gasta crédito
duplicado em retry. Execução real exige confirmação explícita.

## Prompts de efeito (padrão foley)

Descrever: material + gesto único + ataque + cauda + exclusões.
Exemplo de formato:

```json
{
  "duration_seconds": 0.8,
  "prompt_influence": 0.45,
  "text": "One fine, short dry brush of a thumb against the deckled edge of a
    single thick uncoated art print. Close studio foley, tiny fibrous grain
    ending in a muted soft contact on velvet. One gesture, no deck shuffle,
    no sharp snap, no voices, no ambience, no music, clean tail."
}
```

## Prompt de trilha (padrão musical)

- Instrumental, idioma inglês no prompt, marcações de tempo em segundos como guia
  (não letra), geradas a partir dos tempos medidos das palavras.
- Indicar: formação, tom, gesto que retorna, o que remover em cada passagem,
  centro livre para a voz, exclusões (sem bateria, sem vocal, sem vinheta final).
- A cama fica abaixo da voz por medição de RMS dentro do gate de palavras
  (referência: ~16 dB abaixo), não por valor absoluto.

## Mix e verificação

- Stems entregues: narração timeline (mono central), cama instrumental,
  assinatura, timeline de efeitos. O pré-master é a soma exata dos stems.
- Alvo: -15 LUFS-I, teto -1,4 dBTP, diferença de soma mono verificada.
- Manifesto com sha256 de cada arquivo. Relatório de qualidade honesto:
  o que foi medido, o que falta ouvir com escuta humana.
- Nenhum efeito invade uma sílaba decisiva: contato e cauda respeitam os
  intervalos de palavra.
