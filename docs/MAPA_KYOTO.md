# Kyoto · Fushimi Inari (feito no Blender)

O segundo mapa virou uma arena fechada de **2560 × 1920 px**, toda renderizada no Blender com o `tools/blender/kyoto.py`: um santuário nas montanhas ao entardecer.

## O que tem

- **Corredor dos mil portões**: cinco torii vermelhos grandes ao norte e cinco ao sul do jardim. As pernas bloqueiam, o vão do meio passa (o portão em si é só enfeite).
- **Jardim de cascalho** no centro, onde o herói nasce: círculos rastelados, pedras de musgo e uma muretinha de pedra.
- **Dois lagos de carpas** com vitórias-régias, margem de pedra e peixes alaranjados.
- **Floresta em volta**, de bordos vermelhos e cedros, com copas em camadas e feixes de luz dourada entre as árvores.
- **Caminho de cascalho** leste-oeste com lanternas de pedra, raposas guardiãs na entrada do corredor, cedros sagrados com shimenawa e bambuzais.
- Vagalumes por cima de tudo (`ambient: 'fireflies'`).

## Obstáculos

| Peça | Colisão |
| --- | --- |
| Torii grande (10) | só as pernas (colisão escondida); o portão é enfeite |
| Lanternas de pedra, raposas, cedros, bordos, pedras, bambuzais | sim |
| Lagos | sim (círculos escondidos, o lago já está no chão) |

## Como refazer

```bash
blender -b -P tools/blender/kyoto.py -- tudo      # chão + obstáculos + js/data/kyoto.js
blender -b -P tools/blender/kyoto.py -- chao
blender -b -P tools/blender/kyoto.py -- props     # ou: props toriiG cedro bambu
KIZUNA_PREVIEW=1 blender -b -P tools/blender/kyoto.py -- chao   # render pequeno, para conferir rápido
```

As posições dos obstáculos vêm do script (`build_obstacles`, com sorteio fixo) e vão sozinhas para `js/data/kyoto.js`.
