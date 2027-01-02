# Mapas

Cada mapa é uma arena infinita: o chão se repete enquanto o herói anda, e os yokais sempre surgem em volta dele. O que muda de um mapa para outro é o cenário, a paleta, os yokais e uma regra especial.

## Como um mapa é montado

- **Grade da rua:** linhas no chão a cada 96 px dão a sensação de movimento.
- **Decoração por célula:** o mundo é dividido em blocos de 420 px. Uma função de hash a partir das coordenadas do bloco decide, sempre do mesmo jeito, se ali tem uma lanterna, um torii ou nada. Assim o cenário não precisa ser guardado na memória e continua igual quando o herói volta.
- **Camada de tela:** pétalas de sakura caem por cima de tudo, presas à tela e não ao mundo.

## Mapa atual

### Neo-Tóquio · Asakusa à noite

| Item | Valor |
| --- | --- |
| Paleta | roxo noite `#0d0a1a`, neon rosa e dourado |
| Decoração | lanternas chōchin vermelhas e portões torii |
| Yokais | Hitodama, Kappa, Karakasa, Oni |
| Chefe | Gashadokuro (3:30, 5:30, 7:30 e 9:10, cada vez mais forte) |
| Eventos | cercos de almas (2:10), guarda-chuvas (4:10) e Kappa (6:10), horda de almas vinda de um lado só (7:00) e cerco de Oni (8:00) |
| Regra especial | nenhuma (mapa de introdução) |

### Caminho dos Mil Torii · Kyoto

| Item | Valor |
| --- | --- |
| Paleta | vinho escuro `#1d0a0e`, vermelho torii e folhas laranja |
| Decoração | fileiras de cinco torii (corredores), lanternas de pedra, bordos, estátuas de raposa e lanternas de papel |
| Yokais | Hitodama, Kitsune, Tengu, Karakasa, Oni, Kappa |
| Chefes | Gashadokuro (3:30 e 7:30) e Jorōgumo (5:30 e 9:10), a aranha que prende o herói com teias e redes |
| Eventos | Cerco das Kitsune (2:00), Revoada de Tengu (4:00), cerco de almas (5:40), cerco de Oni (7:50) |
| Como liberar | vencer uma partida em Asakusa |
| Regra especial | corredores dos torii: dentro deles o herói corre 20% mais rápido e os yokais (fora os chefes) andam 30% mais devagar. O chão do corredor brilha em laranja e acende mais com o herói dentro |

A arte do cenário vem de `tools/blender/cenario.py` (torii, lanterna de pedra, bordo, estátua de raposa e lanterna de papel, um PNG de 192 × 192 cada em `assets/sprites/props/`). Sem os arquivos, o renderer desenha as peças com formas simples.

### Canal de Dōtonbori · Osaka (em obras)

Mapa 3, ainda em prévia: está em `WIP_MAPS` no [config.js](../js/config.js), fora do menu normal. Para jogar, abra o jogo com `?dev` no endereço (por exemplo `https://kaiomeireles.github.io/kizuna-rush/?dev`). Na prévia ele não pede vitória em Kyoto e não conta para missões, conquistas nem ranking.

Com `?dev` também vale a tecla **B** durante a partida, em qualquer mapa: ela chama um chefe perto do herói (Gashadokuro, Jorōgumo e Ōmukade, um por vez). Serve para testar os ataques e a arte sem esperar o minuto certo. A partida em que a tecla foi usada vira teste e não conta para ranking, missões, conquistas nem para abrir mapas.

| Item | Valor |
| --- | --- |
| Paleta | azul-noite `#0c0a24`, ciano do neon e vermelho das lanternas |
| Cenário | canal de leste a oeste ao norte do centro, três pontes, passeios de madeira com lanternas, rua das barracas ao sul e fachadas com letreiros gigantes |
| Yokais | Hitodama, Kappa (desde 0:25), Karakasa, Kitsune, Oni, Rokurokubi (desde 4:40), Tengu |
| Chefes | Gashadokuro (3:30), Jorōgumo (5:30) e a dona do canal, a Ōmukade (7:30 e 9:10), centopeia que cerca o herói com marcas e uma saída só, avança em fila pelo chão e chama kappa |
| Eventos | Cardume de Kappa (2:00 e 8:00), cerco de 12 Oni (4:10), horda de almas (6:00) |
| Como liberar | vencer uma partida em Kyoto (quando sair da prévia) |
| Regra especial | água do canal: o herói anda 30% mais devagar e os yokais 20%, mas o kappa nada 30% mais rápido. As pontes são terra firme. A água brilha em azul e acende mais com o herói dentro |

**O que falta para sair da prévia**

1. Renderizar o chão: `blender -b -P tools/blender/dotonbori.py -- chao` (gera `assets/maps/dotonbori.png`).
2. Gerar a miniatura e o fundo do menu com os dois comandos `magick` de [MENU.md](MENU.md).
3. Passar a entrada de `WIP_MAPS` para `MAPS` e tirar `wip` e `test`.
4. Renderizar a Ōmukade (`blender -b -P tools/blender/yokai.py -- omukade saida/omukade`) e tirar ela de `YOKAI_SPRITES.pending`.
5. Fechar o balanceamento com partidas de verdade. Na simulação de 02/01, já com a Ōmukade e o ajuste de sábado (32 partidas por herói), uns 32% das partidas venceram, contra uns 43% em Kyoto na mesma rodada. O mapa 3 pode ser mais difícil que Kyoto, mas a Akari ficou atrás (22%).

Os dados da arena (`js/data/dotonbori.js`, com a água e as pontes) saem sem o Blender: `python3 tools/blender/dotonbori.py dados`.

### Pátio da Academia (teste)

Arena fechada feita no Blender, com obstáculos que bloqueiam o herói e os yokais. Detalhes em [MAPA_BLENDER.md](MAPA_BLENDER.md).

## Mapas planejados

| Mapa | Cidade real | Clima | Yokais principais | Regra especial |
| --- | --- | --- | --- | --- |
| Shinjuku Neon | Tóquio | Arranha-céus e telões | Karakasa, Rokurokubi | Telões apagam e escurecem a tela por alguns segundos |
| Parque dos Cervos | Nara | Templos e gramado | Hitodama, Nurikabe | Cervos neutros atrapalham o caminho |
| Festival de Neve | Sapporo | Esculturas de gelo | Yuki-onna | Chão escorregadio |
| Ilhas do Sul | Okinawa | Praia e castelo Shuri | Ōmukade (chefe) | Maré sobe e diminui a arena |

## Como um mapa é definido

Cada mapa é uma entrada de `MAPS` no [config.js](../js/config.js). A partida recebe o mapa e usa as ondas, os chefes e os eventos dele; o renderer usa a paleta e o cenário.

```js
{
  id: 'kyoto',
  name: 'Caminho dos Mil Torii',
  city: 'Kyoto',
  scenery: 'kyoto', // qual decoração o renderer desenha
  palette: { skyTop, skyBottom, grid, petal, accent },
  waves: [ { from: 0, pool: ['hitodama'] }, { from: 90, pool: ['hitodama', 'kitsune', 'tengu'] } ],
  bosses: [ { at: 210, type: 'gashadokuro', hpMult: 0.2 } ],
  events: [ { at: 120, enemy: 'kitsune', count: 26, label: 'Cerco das Kitsune!' } ],
  unlock: { type: 'vitoria', map: 'asakusa' }, // null = já liberado
}
```

Um evento é um cerco (os yokais fecham um círculo em volta do herói, com uma brecha) a menos que tenha `kind: 'horde'`: aí todos vêm de um lado só, em fileiras, escolhido entre os lados com espaço livre na arena.

O save guarda `selectedMap`, `wins` (mapas vencidos) e `bestTimeByMap` (melhor tempo por mapa).
