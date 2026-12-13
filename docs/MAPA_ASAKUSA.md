# Neo-Tóquio · Asakusa (feito no Blender)

O mapa de introdução ganhou uma arena fechada de **2560 × 1920 px**, toda renderizada no Blender com o `tools/blender/asakusa.py`: uma Neo-Tóquio futurista, à noite e na chuva.

## O que tem

- **Praça da Mandala** no centro, onde o herói nasce: anéis de luz, oito raios, hexágono e o núcleo azul.
- **Duas avenidas de neon** em cruz (ciano de um lado, rosa do outro, faixa amarela tracejada) e setas que levam à praça.
- **Canal** ao sul, com água brilhando e **três pontes** (as únicas passagens).
- **Telhados** em volta, com antenas, luzes de aviso e helipontos, e vitrines de neon nas calçadas.
- **Portão do Trovão** ao norte: só os pilares bloqueiam, a avenida passa no meio.
- Chuva por cima de tudo (`ambient: 'rain'`).

## Obstáculos

| Peça | Colisão |
| --- | --- |
| Torre holográfica (4, em volta da praça) | sim |
| Poste de luz, máquina de venda, barraca yatai, hovercar, painel de neon, lanterna | sim |
| Pilares do Portão do Trovão e o canal (fora das pontes) | sim, mas a colisão é escondida (`draw: false`) |
| O portão em si (a viga e o telhado) | só enfeite (`solid: false`) |

## Como refazer

```bash
blender -b -P tools/blender/asakusa.py -- tudo      # chão + obstáculos + js/data/asakusa.js
blender -b -P tools/blender/asakusa.py -- chao      # só o chão
blender -b -P tools/blender/asakusa.py -- props     # só os obstáculos (ou: props hovercar poste)
KIZUNA_PREVIEW=1 blender -b -P tools/blender/asakusa.py -- chao   # render pequeno, para conferir rápido
```

Precisa do Blender 5 e do ImageMagick (`magick`). Para mexer no mapa, edite as listas do script (`build_obstacles` e as funções de cada peça) e rode de novo: as posições vão sozinhas para `js/data/asakusa.js`.
