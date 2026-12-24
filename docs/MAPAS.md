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

### Pátio da Academia (teste)

Arena fechada feita no Blender, com obstáculos que bloqueiam o herói e os yokais. Detalhes em [MAPA_BLENDER.md](MAPA_BLENDER.md).

## Mapas planejados

| Mapa | Cidade real | Clima | Yokais principais | Regra especial |
| --- | --- | --- | --- | --- |
| Shinjuku Neon | Tóquio | Arranha-céus e telões | Karakasa, Rokurokubi | Telões apagam e escurecem a tela por alguns segundos |
| Dōtonbori | Osaka | Canal e letreiros | Kappa, Oni | Pontes sobre o canal; água deixa o herói lento |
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
