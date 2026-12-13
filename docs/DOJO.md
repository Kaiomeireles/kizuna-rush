# Dojo e Ameaça

O Dojo é a progressão que **fica para sempre**: as moedas de cada partida compram treinos que valem para todas as próximas. Antes eram 6 treinos e 30 níveis. Desde a v0.2.4 ele tem **21 treinos em 5 caminhos, 96 níveis e 24.015 moedas** para fechar tudo.

![Os 18 ícones do Dojo](media/dojo.png)

## Como funciona

- Cada treino tem níveis. O custo do nível `n` é `base × (1 + n × 0,8)`, arredondado: o primeiro é barato e o último pesa.
- Alguns treinos **só abrem depois de outro**. O cartão trancado diz exatamente o que falta ("Requer Treino de Resistência nível 3").
- A **Maestria** de cada herói e a **Faixa Preta** ficam no fim: pedem 8 e 45 níveis treinados nos outros caminhos.
- Tudo é calculado na criação da partida (`Game`, em `js/game.js`), a partir de `META_UPGRADES` em `js/config.js`. Para criar um treino novo basta um item na lista e um ícone em `assets/sprites/dojo/<id>.png` (um teste confere os dois).

## Os treinos

### Corpo

| Treino | Efeito por nível | Níveis | Custo | Libera com |
| --- | --- | --- | --- | --- |
| Treino de Resistência | +10 de vida máxima | 5 | 325 | — |
| Chá Verde | Regenera 0,15 de vida por segundo | 5 | 1040 | — |
| Couraça de Bambu | -1% de dano recebido | 5 | 1170 | Treino de Resistência nível 3 |
| Fôlego do Tigre | +0,03 s de proteção depois de um golpe | 4 | 880 | Chá Verde nível 2 |

### Lâmina

| Treino | Efeito por nível | Níveis | Custo | Libera com |
| --- | --- | --- | --- | --- |
| Treino de Força | +5% de dano | 5 | 780 | — |
| Concentração | -1,5% de recarga das armas | 5 | 1430 | Treino de Força nível 2 |
| Golpe Amplo | +2% de área dos golpes | 5 | 1300 | Treino de Força nível 2 |
| Olho de Águia | +1% de chance de golpe crítico | 5 | 1560 | Concentração nível 2 |

### Espírito

| Treino | Efeito por nível | Níveis | Custo | Libera com |
| --- | --- | --- | --- | --- |
| Treino de Corrida | +4% de velocidade | 5 | 455 | — |
| Meditação | +15% de alcance para coletar | 5 | 325 | — |
| Sabedoria dos Anciãos | +4% de experiência | 5 | 1170 | Meditação nível 2 |
| Eco do Kizuna | +5% de carga do especial por abate | 5 | 1300 | Sabedoria dos Anciãos nível 1 |
| Mestre das Cartas | +1 troca de cartas por partida | 3 | 810 | Sabedoria dos Anciãos nível 2 |
| Segundo Fôlego | Volta uma vez com 40% da vida ao cair | 1 | 600 | Treino de Resistência nível 5 e Chá Verde nível 3 |

### Fortuna

| Treino | Efeito por nível | Níveis | Custo | Libera com |
| --- | --- | --- | --- | --- |
| Gato da Sorte | +10% de moedas por partida | 5 | 910 | — |
| Cofre do Dojo | Começa a partida com +10 moedas | 5 | 780 | Gato da Sorte nível 1 |
| Trevo de Inari | +10% de chance de onigiri dos yokais | 5 | 1170 | Gato da Sorte nível 2 |

### Maestria

| Treino | Efeito por nível | Níveis | Custo | Libera com |
| --- | --- | --- | --- | --- |
| Maestria de Akari | Só para a Akari: +3% de dano e +4 de vida | 5 | 1950 | Treinar 8 níveis no total |
| Maestria de Daichi | Só para o Daichi: +3% de dano e +4 de vida | 5 | 1950 | Treinar 8 níveis no total |
| Maestria de Yumi | Só para a Yumi: +3% de dano e +4 de vida | 5 | 1950 | Treinar 8 níveis no total |
| Faixa Preta | +1,5% de dano, +1,5% de velocidade e +4 de vida | 3 | 2160 | Treinar 45 níveis no total |

Os ícones são amuletos *omamori* feitos no Blender (`tools/blender/dojo.py`). A Maestria usa o retrato do herói.

## Efeitos novos desta versão

| Efeito | O que faz no jogo |
| --- | --- |
| **Armadura** | reduz todo dano recebido (máximo 5%) |
| **Fôlego do Tigre** | aumenta o tempo de proteção depois de um golpe |
| **Olho de Águia** | chance de golpe crítico para qualquer arma |
| **Eco do Kizuna** | cada abate carrega mais o especial |
| **Mestre das Cartas** | botão *Trocar cartas* (tecla **R**) na subida de nível: sorteia três cartas novas sem gastar o nível |
| **Segundo Fôlego** | ao morrer, volta **uma vez** com 40% da vida, proteção e uma onda que empurra os yokais |
| **Cofre do Dojo** | a partida começa com moedas |
| **Trevo de Inari** | yokais soltam onigiri de cura com mais frequência |

## Ameaça: o que fazer quando o Dojo está cheio

Na simulação, o Dojo completo vence quase **100%** das partidas. Para não acabar o jogo, existe a **Ameaça**, um seletor de dificuldade no menu, abaixo da ficha do herói.

| Ameaça | Nome | Vida dos yokais | Dano dos yokais | Moedas | Grupos de yokais |
| --- | --- | --- | --- | --- | --- |
| 0 | Calmaria | normal | normal | normal | normal |
| 1 | Inquietude | +50% | +25% | +25% | 8% mais rápidos |
| 2 | Agitação | +100% | +50% | +50% | 16% mais rápidos |
| 3 | Tormenta | +150% | +75% | +75% | 24% mais rápidos |
| 4 | Calamidade | +200% | +100% | +100% | 32% mais rápidos |
| 5 | Apocalipse | +250% | +125% | +125% | 40% mais rápidos |

- Chefes sofrem só metade do aumento de vida.
- **Para subir de nível de Ameaça é preciso vencer no nível atual.** O jogo guarda o maior nível vencido (`threatCleared`) no save.
- O nível usado aparece no fim da partida.

## Números (simulação)

Bot que desvia e escolhe cartas, 60 partidas por herói em Asakusa (13/12/2026). São **números de bot**, não de gente: servem para comparar, não para prometer.

| Situação | Akari | Daichi | Yumi |
| --- | --- | --- | --- |
| Sem Dojo, Ameaça 0 | 43% | 28% | 30% |
| Dojo pela metade, Ameaça 0 | 93% | 93% | 87% |
| Dojo completo, Ameaça 0 | 98% | 100% | 100% |
| Dojo completo, Ameaça 3 | 88% | 95% | 95% |
| Dojo completo, Ameaça 5 | 53% | 80% | 72% |

O comando é `node tools/balanco.mjs 40 asakusa tudo 5` (partidas, mapa, Dojo `nenhum|metade|tudo|solo:<id>` e nível de Ameaça).
