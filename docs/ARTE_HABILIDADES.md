# Arte das habilidades

Virtudes (passivas) e efeitos dos especiais, renderizados no Blender por [tools/blender/habilidades.py](../tools/blender/habilidades.py), com a mesma câmera e luz do resto da arte. O kunai da Akari vem de [armas.py](../tools/blender/armas.py) ([ARTE_ARMAS.md](ARTE_ARMAS.md)).

| Tipo | Pasta | Tamanho | Onde aparece |
| --- | --- | --- | --- |
| Virtude | `assets/sprites/habilidades/<id>.png` | 128 × 128 | cartas de subida de nível e pausa |
| Efeito | `assets/sprites/efeitos/<id>.png` | `corte` 256 × 256, `selo` 256 × 256 | quando o especial dispara |

## Virtudes: amuletos omamori

Cada passiva é um amuleto de tecido com uma marca brilhante, em cores diferentes para reconhecer de relance.

| Virtude | Cor | Marca |
| --- | --- | --- |
| Força | vermelho | duas setas para cima |
| Foco | azul | alvo de círculos |
| Vigor | verde | coração |
| Passo do Vento | turquesa | espiral |
| Ímã Espiritual | rosa | magatama (conta curva) |
| Amplitude | violeta | ondas que se abrem |
| Armadura de Bambu | verde-bambu | três colmos de bambu com uma folha |

## Efeitos dos especiais

| Especial | Efeito |
| --- | --- |
| Tempestade de Kunai (Akari) | 24 kunai voam para fora do herói em todas as direções, com um rastro. |
| Corte do Horizonte (Daichi) | Onda de corte dourada, com miolo claro, que atravessa a tela e some. |
| Selo dos Mil Ofuda (Yumi) | Selo mágico (anéis, hexagrama e marcas de tinta) que se abre girando. |

O desenho no jogo fica em `drawUltimate`, no [renderer.js](../js/renderer.js). Sem o arquivo do efeito, o renderer usa as linhas e círculos de antes.

## Renderizar de novo

```bash
blender -b -P tools/blender/habilidades.py -- virtudes assets/sprites/habilidades
blender -b -P tools/blender/habilidades.py -- efeitos assets/sprites/efeitos
magick mogrify -resize 50% assets/sprites/habilidades/*.png assets/sprites/efeitos/selo.png
```

O `corte` não é reduzido, porque é esticado na tela e precisa de resolução.
