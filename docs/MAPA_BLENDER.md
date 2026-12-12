# Mapa feito no Blender: Pátio da Academia (teste)

O primeiro mapa de arena fechada. Serve para testar o que muda quando o mundo tem limite e obstáculos: o herói e os yokais não passam por pilares, pedras e pelo lago. Tudo sai de [tools/blender/patio.py](../tools/blender/patio.py).

> **Estado:** mapa de teste, marcado com `test: true`. Aparece no menu como "Tóquio · teste" e as partidas dele **não vão para o ranking do mundo**.

## O que o Blender gera

| Arquivo | O que é |
| --- | --- |
| `assets/maps/patio.png` | O chão visto de cima, 2048 × 1536 px (32 px por unidade). Lajes, caminhos em cruz, areia do dojo com ancinho, lago com carpas e lótus, muro e musgo. |
| `assets/sprites/props/{pilar,pedra,sino,sakura,boneco}.png` | Os obstáculos, na mesma vista 3/4 do cenário de Kyoto (192 × 192). A lanterna de pedra vem do cenário de Kyoto. |
| `js/data/patio.js` | A arena e a posição de cada obstáculo, **gerado pelo script**. Assim o Blender e o jogo nunca discordam. |

## Obstáculos

| Peça | Colisão (raio) | Quantidade |
| --- | --- | --- |
| Pilar | 18 px | 6, em anel em volta do dojo |
| Pedra | 48 px | 5 |
| Sino do templo | 38 px | 1 |
| Sakura | 29 px | 4 |
| Boneco de treino | 18 px | 4, perto do dojo |
| Lanterna de pedra | 19 px | 4, ao longo dos caminhos |
| Lago | 144 px | 1 |

O centro da arena fica livre: é onde o herói começa.

## Regras na partida

- O herói e os yokais ficam dentro da arena (com 36 px de folga do muro) e são empurrados para fora dos obstáculos. A lógica é `keepInArena`, em [game.js](../js/game.js).
- Os yokais nascem sempre dentro da arena, mesmo com o herói colado no muro.
- Projéteis das armas atravessam os obstáculos (por enquanto).
- O herói passa por trás de um obstáculo mais ao norte e pela frente de um mais ao sul: o renderer desenha cada peça antes ou depois dele, conforme a posição (`drawObstacles`).
- Mapas sem `arena` continuam infinitos, como antes.

## Como refazer

```bash
blender -b -P tools/blender/patio.py -- tudo
magick mogrify -resize 50% assets/sprites/props/{pilar,pedra,sino,sakura,boneco}.png
magick assets/maps/patio.png -dither None -colors 160 PNG8:assets/maps/patio.png
```

Para mudar um obstáculo de lugar, edite a lista `OBSTACLES` no script e rode de novo. O chão não muda; só o `js/data/patio.js`:

```bash
blender -b -P tools/blender/patio.py -- dados js/data
```

## Como a arena entra em `MAPS`

```js
{
  id: 'patio',
  test: true,
  arena: { width: 2048, height: 1536, image: 'assets/maps/patio.png', obstacles: [{ type: 'pilar', x: 352, y: 0, r: 18 }, ...] },
  ...
}
```

## Ideias para depois

- Os projéteis pararem em obstáculos grandes (pedra, muro).
- Um evento só deste mapa, como yokais saindo do lago.
- Mais mapas de arena (Dōtonbori com canal e pontes) pelo mesmo caminho.


## Visual novo (0.2.1)

O Pátio ganhou luz de fim de tarde: poças douradas nas lanternas e no sino, oito braseiros em volta do dojo, tapetes de pétalas sob as sakuras, ondas no lago e brilho pós-render (`tools/blender/mundo.py`). Os obstáculos e a colisão não mudaram. Com `KIZUNA_PREVIEW=1` o chão renderiza pequeno para conferir rápido.
