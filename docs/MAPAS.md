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
| Chefe | Gashadokuro (5:00 e 9:00) |
| Regra especial | nenhuma (mapa de introdução) |

## Mapas planejados

| Mapa | Cidade real | Clima | Yokais principais | Regra especial |
| --- | --- | --- | --- | --- |
| Shinjuku Neon | Tóquio | Arranha-céus e telões | Karakasa, Rokurokubi | Telões apagam e escurecem a tela por alguns segundos |
| Caminho dos Mil Torii | Kyoto | Montanha com portões vermelhos | Kitsune, Tengu | Corredores estreitos entre torii |
| Dōtonbori | Osaka | Canal e letreiros | Kappa, Oni | Pontes sobre o canal; água deixa o herói lento |
| Parque dos Cervos | Nara | Templos e gramado | Hitodama, Nurikabe | Cervos neutros atrapalham o caminho |
| Festival de Neve | Sapporo | Esculturas de gelo | Yuki-onna | Chão escorregadio |
| Ilhas do Sul | Okinawa | Praia e castelo Shuri | Ōmukade (chefe) | Maré sobe e diminui a arena |

## Modelo de dados de um mapa (planejado)

```js
{
  id: 'kyoto-torii',
  name: 'Caminho dos Mil Torii',
  city: 'Kyoto',
  palette: { background: '#140b0b', grid: '#ff5b4a22', accent: '#ff5b4a' },
  decorations: ['torii', 'lanterna', 'pedra'],
  waves: [ { from: 0, pool: ['kitsune'] }, { from: 90, pool: ['kitsune', 'tengu'] } ],
  bosses: [ { at: 300, type: 'joroogumo' } ],
  rule: 'corredores', // regra especial do mapa
  unlock: { type: 'vitoria', map: 'asakusa' },
}
```
