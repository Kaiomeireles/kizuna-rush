<p align="center">
  <img src="docs/media/banner.svg" alt="Kizuna Rush 絆ラッシュ" width="100%">
</p>

<p align="center">
  <a href="https://kaiomeireles.github.io/kizuna-rush/"><img alt="Jogar agora" src="https://img.shields.io/badge/jogar_agora-navegador-ff4d8d?style=for-the-badge"></a>
  <img alt="Versão" src="https://img.shields.io/badge/demo-v0.2.0_Kappa-3ecf6e?style=for-the-badge">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-puro-7c5cff?style=for-the-badge&logo=javascript&logoColor=white">
  <img alt="Celular" src="https://img.shields.io/badge/celular-suportado-3ecf6e?style=for-the-badge">
</p>

<p align="center">
  <b>Roguelite de sobrevivência no navegador.</b><br>
  Em 2087, uma fenda liga Neo-Tóquio ao mundo dos espíritos. Estudantes da Academia Kizuna usam artes tradicionais japonesas para segurar a invasão de yokais.<br>
  Sobreviva 10 minutos, suba de nível, monte sua build e entre no ranking.
</p>

<p align="center">
  <a href="#como-jogar">Como jogar</a> ·
  <a href="#heróis">Heróis</a> ·
  <a href="#yokais">Yokais</a> ·
  <a href="#versões">Versões</a> ·
  <a href="PATCH_NOTES.md">Notas de atualização</a> ·
  <a href="ROADMAP.md">Roadmap</a> ·
  <a href="#contribuir">Contribuir</a> ·
  <a href="#english">English</a>
</p>

<p align="center">
  <img src="docs/media/gameplay.gif" alt="Yumi enfrentando uma horda de yokais em Asakusa" width="720">
</p>

## Como jogar

| Ação | Computador | Celular |
| --- | --- | --- |
| Mover | WASD ou setas | Arraste o dedo em qualquer ponto da tela |
| Especial Kizuna | Espaço | Botão redondo no canto |
| Escolher melhoria | 1, 2 ou 3 | Toque no cartão |
| Pausar | P ou Esc | Botão II |
| Som ligado/desligado | M | Botão ♪ |
| Contador de FPS | F | Só no teclado |

1. **Escolha um herói** no menu. Cada um começa com uma arma e um especial diferente.
2. **Sobreviva.** O herói ataca sozinho. Você só se move e desvia.
3. **Pegue os orbes de espírito.** Cada nível oferece 3 melhorias: arma nova, nível de arma ou passiva.
4. **Use o especial** quando a barra encher. Ele limpa a tela nos momentos de aperto.
5. **Derrote os chefes** aos 5 e aos 9 minutos e aguente até os 10.
6. **Treine no Dojo.** As moedas da partida compram melhorias permanentes para a próxima.

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/media/especial.gif" alt="Especial de Daichi, Corte do Horizonte" width="100%"><br><sub>Especial Kizuna: o Corte do Horizonte de Daichi</sub></td>
    <td align="center" width="50%"><img src="docs/media/chefe.gif" alt="Akari contra a horda de oni aos 5 minutos" width="100%"><br><sub>Aos 5 minutos a horda de oni chega com o Gashadokuro</sub></td>
  </tr>
</table>

## Heróis

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/heroi-akari.gif" alt="Akari em ação" width="100%"><br>
      <b>Akari Tsujimoto 忍</b><br>
      <sub>Ninja · rápida e frágil</sub><br><br>
      Arma: <b>Shuriken</b><br>
      Especial: <b>Tempestade de Kunai</b><br>
      Vida 80 · Velocidade 215
    </td>
    <td align="center" width="33%">
      <img src="docs/media/heroi-daichi.gif" alt="Daichi em ação" width="100%"><br>
      <b>Daichi Morikawa 侍</b><br>
      <sub>Samurai · resistente e forte</sub><br><br>
      Arma: <b>Katana</b><br>
      Especial: <b>Corte do Horizonte</b><br>
      Vida 130 · Dano +25%
    </td>
    <td align="center" width="33%">
      <img src="docs/media/heroi-yumi.gif" alt="Yumi em ação" width="100%"><br>
      <b>Yumi Shirakawa 陰</b><br>
      <sub>Onmyōji · dano em área</sub><br><br>
      Arma: <b>Ofuda</b><br>
      Especial: <b>Selo dos Mil Ofuda</b><br>
      Vida 95 · Área +25%
    </td>
  </tr>
</table>

História completa de cada um e os próximos heróis em [Personagens](docs/PERSONAGENS.md).

## Yokais

| | Yokai | O que faz |
| --- | --- | --- |
| 魂 | **Hitodama** | Chama de alma. Fraca, chega em bando desde o começo. |
| 河 | **Kappa** | Mais resistente, aparece aos 30 segundos. |
| 傘 | **Karakasa** | Guarda-chuva assombrado e rápido. Exige movimento. |
| 鬼 | **Oni** | Lento, aguenta muito e bate forte. Às vezes larga moedas. |
| 狐 | **Kitsune** | Raposa espiritual: some por um instante e reaparece perto de você. Sumida, não leva dano. |
| 天 | **Tengu** | Para, avisa com uma linha vermelha e mergulha reto e rápido. Saia da linha. |
| 骸 | **Gashadokuro** | Chefe esqueleto gigante, quatro vezes por partida. Ataca marcando o chão e enfurece com metade da vida. |

Todos vêm do folclore japonês tradicional. Nada é tirado de anime ou jogo existente.

**Atenção ao chão:** marcas vermelhas avisam onde vai explodir. Saia de dentro do círculo antes que ele feche.

## Armas e melhorias

| Arma | Como ataca |
| --- | --- |
| Shuriken | Leque de estrelas no yokai mais próximo |
| Katana | Corte em arco no yokai mais próximo |
| Ofuda | Selos de papel que explodem em área |
| Kitsunebi | Chamas de raposa que giram em volta do herói |
| Kusarigama | Foice presa a uma corrente: sai, volta e corta nas duas passadas |
| Taiko | Batida de tambor que empurra tudo para longe |

Cada arma vai até o nível 5, e o herói carrega até 4. Passivas: Força, Foco, Vigor, Vento, Ímã e Amplitude. Detalhes em [Progressão](docs/PROGRESSAO.md).

**Evoluções:** uma arma no nível 5 com a passiva certa abre uma carta dourada e vira uma arma lendária: Fūma Tempestade, Lâmina da Aurora, Grande Selo, Nove Chamas e Trovão de Raijin. A Enciclopédia, no menu, guarda as que você descobriu.

## Mapas

| Mapa | Como liberar | O que muda |
| --- | --- | --- |
| **Neo-Tóquio · Asakusa** | já liberado | Ruas de neon, lanternas e torii. O mapa de introdução. |
| **Caminho dos Mil Torii · Kyoto** | vencer em Asakusa | Corredores de torii vermelhos; as Kitsune e os Tengu são os principais yokais. |

## Versões

Até o lançamento, cada versão é uma demo com nome de yokai. Depois vem a 1.0 e as atualizações 1.1, 1.2...

| Versão | Nome | Estado | O que traz |
| --- | --- | --- | --- |
| v0.2.0 | Kappa 河童 | 🟢 atual | Kitsune e Tengu, arma Kusarigama, 5 evoluções de arma, mapa de Kyoto e arte 3D dos personagens |
| v0.1.3 | Kodama 木霊 | ✅ lançada | Som e música, ranking do mundo, golpe crítico e barra de vida no herói |
| v0.1.2 | Kodama 木霊 | ✅ lançada | Mais difícil: chefes fortes, cerco de yokais e áreas de perigo no chão |
| v0.1.1 | Kodama 木霊 | ✅ lançada | Começo mais rápido, aviso de dano e Dojo mais barato |
| v0.1.0 | Kodama 木霊 | ✅ lançada | 3 heróis, 5 armas, 5 yokais, Dojo e ranking local |
| v0.3.0 | Tengu 天狗 | 📅 planejada | Ranking online semanal |
| v1.0.0 | Lançamento | 📅 planejada | Mapas novos, mais heróis e conquistas |

- [Notas de atualização](PATCH_NOTES.md): buffs, nerfs e o que está de olho no balanceamento.
- [CHANGELOG](CHANGELOG.md): tudo que mudou em cada versão.
- [Roadmap](ROADMAP.md): o plano semana a semana.

## Tecnologias

- HTML, CSS e JavaScript puro (módulos ES), sem framework e sem etapa de build
- Canvas 2D para o jogo e DOM para menus e HUD
- `localStorage` para progresso, ranking e estatísticas das partidas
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
tools/gerar-gifs.mjs  grava os GIFs deste README a partir do jogo de verdade
tests/                testes das fórmulas (npm test)
```

## Rodar no computador

Os módulos ES precisam de um servidor local (abrir o arquivo direto não funciona):

```bash
git clone https://github.com/Kaiomeireles/kizuna-rush.git
cd kizuna-rush
npx serve .
```

Depois abra o endereço que aparecer no terminal.

Para rodar os testes, gerar de novo os GIFs do README e rodar o simulador de balanceamento:

```bash
npm install
npm test
npm run gifs
npm run simular
```

## Contribuir

Ideias, correções e yokais novos são bem-vindos. Só o mantenedor envia commits direto para a `main`, então a ajuda chega por pull request:

1. Faça um fork e crie uma branch, por exemplo `fix/katana-sem-alvo`.
2. Faça seus commits seguindo o [guia de contribuição](CONTRIBUTING.md).
3. Abra um pull request para a `main` e preencha o modelo.
4. O mantenedor revisa e faz o merge.

Para ideias grandes, abra uma issue antes.

## Documentação

- [Design do jogo](docs/GAME_DESIGN.md)
- [Personagens](docs/PERSONAGENS.md)
- [Arte dos personagens (do 3D ao sprite)](docs/ARTE_PERSONAGENS.md)
- [Mapas](docs/MAPAS.md)
- [Progressão](docs/PROGRESSAO.md)
- [Modelo de dados](docs/MODELO_DE_DADOS.md)
- [Ranking online](docs/RANKING_ONLINE.md)
- [Balanceamento](docs/BALANCEAMENTO.md)
- [Notas de atualização (buffs e nerfs)](PATCH_NOTES.md)
- [CHANGELOG](CHANGELOG.md)
- [Roadmap](ROADMAP.md)
- [Como contribuir](CONTRIBUTING.md)

---

## English

<p align="center"><img src="docs/media/gameplay.gif" alt="Gameplay" width="480"></p>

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

### Contributing

Ideas, fixes and new yokai are welcome. Only the maintainer commits straight to `main`, so please fork the repo, work on a branch, and open a pull request to `main`. The maintainer reviews every pull request before merging. See [CONTRIBUTING.md](CONTRIBUTING.md) (in Portuguese) for the commit conventions.

### Originality

Every character is original. Yokai come from traditional Japanese folklore, and places are real Japanese cities. Nothing is taken from existing anime or games.
