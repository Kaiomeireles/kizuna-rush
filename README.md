# Kizuna Rush 絆ラッシュ

**Jogue agora:** https://kaiomeireles.github.io/kizuna-rush/

Roguelite de sobrevivência no navegador. Em 2087, uma fenda liga Neo-Tóquio ao mundo dos espíritos, e estudantes da Academia Kizuna usam artes tradicionais japonesas para segurar a invasão de yokais. Sobreviva 10 minutos, suba de nível, monte sua build e entre no ranking.

*English below.*

## Como jogar

| Ação | Computador | Celular |
| --- | --- | --- |
| Mover | WASD ou setas | Arraste o dedo em qualquer ponto da tela |
| Especial Kizuna | Espaço | Botão redondo no canto |
| Pausar | P ou Esc | Botão II |

O herói ataca sozinho. Você só se move, pega os orbes de espírito e escolhe 1 de 3 melhorias a cada nível. As moedas da partida compram treinos permanentes no Dojo.

## Heróis

| Herói | Estilo | Arma inicial |
| --- | --- | --- |
| Akari Tsujimoto 忍 | Ninja rápida e frágil | Shuriken |
| Daichi Morikawa 侍 | Samurai resistente | Katana |
| Yumi Shirakawa 陰 | Onmyōji de dano em área | Ofuda |

Inimigos: Hitodama, Kappa, Karakasa, Oni e o chefe Gashadokuro, todos do folclore japonês.

## Tecnologias

- HTML, CSS e JavaScript puro (módulos ES), sem framework e sem etapa de build
- Canvas 2D para o jogo e DOM para menus e HUD
- `localStorage` para progresso e ranking local
- GitHub Pages para publicação

## Estrutura

```
index.html            página, HUD e telas
css/style.css         tema visual
js/config.js          dados: heróis, yokais, armas, ondas e Dojo
js/game.js            regras da partida (não desenha nada)
js/weapons.js         comportamento de cada arma
js/renderer.js        desenho no canvas
js/ui.js              menus, HUD e telas
js/input.js           teclado e joystick virtual
js/spatial-hash.js    grade espacial para colisões rápidas
js/storage.js         save no localStorage
js/leaderboard.js     ranking (interface pronta para versão online)
js/stats.js           estatísticas de cada partida para o balanceamento
js/main.js            liga tudo e roda o laço do jogo
docs/                 design do jogo, personagens, mapas, progressão, dados e balanceamento
tools/simular.mjs     simula partidas com um bot para medir o balanceamento
```

## Rodar no computador

Os módulos ES precisam de um servidor local (abrir o arquivo direto não funciona):

```bash
git clone https://github.com/Kaiomeireles/kizuna-rush.git
cd kizuna-rush
npx serve .
```

Depois abra o endereço que aparecer no terminal.

## Documentação

- [Design do jogo](docs/GAME_DESIGN.md)
- [Personagens](docs/PERSONAGENS.md)
- [Mapas](docs/MAPAS.md)
- [Progressão](docs/PROGRESSAO.md)
- [Modelo de dados](docs/MODELO_DE_DADOS.md)
- [Balanceamento](docs/BALANCEAMENTO.md)
- [Notas de atualização (buffs e nerfs)](PATCH_NOTES.md)
- [Roadmap](ROADMAP.md)
- [Como contribuir](CONTRIBUTING.md)

## Roadmap resumido

O jogo ganha uma funcionalidade por dia. Próximos passos: som, novos yokais, evoluções de arma, ranking online semanal, novos heróis e mapas em Kyoto e Osaka. Lista completa no [ROADMAP.md](ROADMAP.md).

---

## English

**Play now:** https://kaiomeireles.github.io/kizuna-rush/

Kizuna Rush is a browser survival roguelite. In 2087 a rift links Neo-Tokyo to the spirit world, and students from Kizuna Academy use traditional Japanese arts to hold back an invasion of yokai. Survive for 10 minutes, level up, build your loadout and climb the leaderboard.

### How to play

Move with WASD or the arrow keys (or drag anywhere on a touch screen). Your hero attacks automatically. Collect spirit orbs, pick 1 of 3 upgrades on each level-up, and press Space (or the round button) to unleash your Kizuna special. Coins earned in a run buy permanent upgrades in the Dojo.

### Tech

Vanilla HTML, CSS and JavaScript (ES modules), Canvas 2D, `localStorage`, hosted on GitHub Pages. No framework and no build step. Game data lives in `js/config.js`, rules in `js/game.js`, drawing in `js/renderer.js`.

### Run locally

```bash
git clone https://github.com/Kaiomeireles/kizuna-rush.git
cd kizuna-rush
npx serve .
```

### Originality

Every character is original. Yokai come from traditional Japanese folklore, and places are real Japanese cities. Nothing is taken from existing anime or games.
