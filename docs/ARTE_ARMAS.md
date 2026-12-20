# Arte das armas

Todas as armas e evoluções são modeladas e renderizadas no Blender por script, com a mesma câmera, luz e contorno dos personagens ([ARTE_PERSONAGENS.md](ARTE_PERSONAGENS.md)). O script é [tools/blender/armas.py](../tools/blender/armas.py).

## Dois tipos de arquivo

| Tipo | Pasta | Tamanho | Vista | Onde aparece |
| --- | --- | --- | --- | --- |
| Ícone | `assets/sprites/armas/<id>.png` | 128 × 128 | 3/4 (câmera a 35° da vertical) | cartas de subida de nível, pausa e Enciclopédia |
| Projétil | `assets/sprites/projeteis/<id>.png` | 64 × 64 | de cima | o que voa na tela |

Ícones: `shuriken`, `katana`, `ofuda`, `kitsunebi`, `taiko`, `kusarigama` e as evoluções `fuma`, `aurora`, `granselo`, `novechamas`, `trovao`, `ryujin`. O ícone da `ryujin` sai da Kusarigama com `tools/icones/ryujin.py`.
Projéteis: `shuriken`, `fuma`, `ofuda`, `granselo`, `foice` e `kunai` (usado pelo especial da Akari).

## Renderizar de novo

```bash
blender -b -P tools/blender/armas.py -- icones assets/sprites/armas
blender -b -P tools/blender/armas.py -- projeteis assets/sprites/projeteis
magick mogrify -resize 50% assets/sprites/armas/*.png assets/sprites/projeteis/*.png
```

O Blender renderiza em dobro (256 e 128) e o `magick` reduz à metade para as bordas ficarem suaves. Para renderizar uma só: `-- icone katana saida` ou `-- projetil foice saida`.

## No jogo

- `WEAPON_ART` no [config.js](../js/config.js) guarda as pastas e o tamanho de cada projétil na tela.
- `SpriteLibrary.drawProjectile` (em [sprites.js](../js/sprites.js)) desenha o projétil girado. Cada projétil sabe o seu sprite (`p.sprite`); a Fūma Tempestade usa `fuma` e o Grande Selo usa `granselo`.
- Sem o arquivo, o renderer desenha as formas simples de antes, e o ícone some das cartas sem quebrar nada.

## Como cada arma foi pensada

| Arma | Ideia do modelo |
| --- | --- |
| Shuriken | Estrela de quatro pontas em duas camadas, com miolo dourado vazado. |
| Katana | Lâmina com fio claro, tsuba dourada e cabo com fitas vermelhas. |
| Ofuda | Papel com faixa e selo vermelhos. |
| Kitsunebi | Chama azul com carinha, e duas chamas pequenas ao lado. |
| Taiko | Tambor de festival com tachas e baquetas cruzadas. |
| Kusarigama | Foice curva, cabo de madeira, corrente e peso. |
| Fūma Tempestade | Estrela azul e dourada com um anel de vento girando. |
| Lâmina da Aurora | Katana dourada diante de um sol. |
| Grande Selo | Ofuda violeta dentro de dois círculos de selo. |
| Nove Chamas | Chama violeta com oito chamas rosa e lilás em volta. |
| Trovão de Raijin | Taiko azul com a pele amarela e raios em volta. |
