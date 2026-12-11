# Modelo de dados

O jogo separa **dados** (o que existe, em `js/config.js`) de **regras** (como funciona, em `js/game.js` e `js/weapons.js`). Abaixo, o formato de cada tipo.

## Herói (`HEROES`)

```js
{
  id: 'akari',               // identificador usado no save e no ranking
  name: 'Akari Tsujimoto',
  role: 'Ninja',
  glyph: '忍',               // kanji desenhado no personagem
  color: '#ff4d8d',
  description: 'texto da tela de seleção',
  stats: {
    maxHp: 80,
    speed: 215,              // pixels por segundo
    damage: 1,               // multiplicador de dano
    area: 1,                 // multiplicador de raio dos golpes
    cooldown: 0.95,          // multiplicador de recarga (menor é melhor)
  },
  weapon: 'shuriken',        // chave de WEAPONS
  ultimate: { name: 'Tempestade de Kunai', damage: 120 },
}
```

## Yokai (`ENEMIES`)

```js
{
  name: 'Kappa',
  glyph: '河',
  color: '#3ecf6e',
  hp: 24,                    // vida base, multiplicada pelo tempo de partida
  speed: 68,
  dps: 14,                   // dano por segundo ao encostar
  radius: 14,
  xp: 2,
  coinChance: 0.05,          // chance de soltar moeda
  coins: 1,                  // opcional: quantas moedas solta
  boss: false,               // opcional: chefes não sofrem empurrão
}
```

## Onda (`WAVES`) e chefe (`BOSSES`)

```js
{ from: 120, pool: ['hitodama', 'kappa', 'karakasa'] } // repetir um nome aumenta a chance
{ at: 300, type: 'gashadokuro' }
```

## Arma (`WEAPONS`)

```js
{
  name: 'Ofuda',
  description: 'Talismã que explode em área.',
  levels: [                  // uma linha por nível, de 1 a 5
    { damage: 16, cooldown: 1.5, count: 1, radius: 55, range: 360 },
  ],
}
```

O comportamento fica em `js/weapons.js`, numa função com o mesmo nome da arma.

## Estado da partida (`Game`)

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `player` | objeto | posição, vida, direção e `stats` já com bônus |
| `weapons` | lista | `{ id, level, timer }` |
| `passives` | mapa | `{ forca: 2, vento: 1 }` |
| `enemies` | lista | yokais vivos |
| `projectiles` | lista | shurikens e ofuda em voo |
| `pickups` | lista | orbes de XP, moedas e cura no chão |
| `effects` | lista | efeitos visuais (cortes, explosões, faíscas, anúncios) |
| `state` | texto | `playing`, `levelup`, `paused` ou `over` |

## Save (`localStorage` → `kizuna-rush:save:v1`)

```json
{
  "coins": 340,
  "upgrades": { "vida": 2, "poder": 1 },
  "selectedHero": "daichi",
  "playerName": "Kaio",
  "runs": 12,
  "bestTime": 412.5
}
```

## Partida no ranking (`kizuna-rush:ranking:v1`)

```json
{
  "name": "Kaio",
  "heroId": "yumi",
  "time": 600,
  "kills": 1873,
  "level": 31,
  "victory": true,
  "score": 9423,
  "week": "2026-W50",
  "date": "2026-12-10T22:15:00.000Z"
}
```

### Ranking online

A classe `OnlineLeaderboard` (`js/online.js`) fala com o Supabase e lê e grava a tabela `scores` (`supabase/schema.sql`). Cada linha tem os campos da partida acima, mais `seconds` (o `time` do jogo), `week` e o identificador anônimo do aparelho, que nunca é devolvido ao jogo. Passo a passo e regras de segurança em [RANKING_ONLINE.md](RANKING_ONLINE.md).
