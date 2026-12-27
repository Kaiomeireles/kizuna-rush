# Arquitetura

Como o código do Kizuna Rush se organiza: quem fala com quem, o que acontece em cada quadro e onde mexer para cada tipo de mudança.

O jogo é JavaScript puro em módulos ES, sem framework e sem etapa de build. O navegador baixa `index.html`, que carrega `js/main.js`, e os `import` puxam o resto. O GitHub Pages serve a pasta raiz da `main` como está.

## Mapa dos módulos

```mermaid
flowchart TD
    main["main.js<br/>liga tudo e roda o laço"]

    subgraph Regras
        game["game.js<br/>partida: herói, yokais, chefes, XP"]
        weapons["weapons.js<br/>como cada arma ataca"]
        spatial["spatial-hash.js<br/>busca rápida de vizinhos"]
    end

    subgraph Dados
        config["config.js<br/>heróis, armas, yokais, mapas"]
        mapas["data/asakusa.js · kyoto.js · patio.js<br/>cenário de cada mapa"]
        lore["lore.js<br/>textos da enciclopédia"]
    end

    subgraph Tela
        renderer["renderer.js<br/>desenha o mundo no canvas"]
        sprites["sprites.js<br/>folhas de sprite"]
        ui["ui.js<br/>menus, HUD e telas"]
        stage["menu-stage.js<br/>herói girando no menu"]
        cores["cores.js<br/>paleta normal e daltonismo"]
        qualidade["qualidade.js<br/>baixa a resolução se o FPS cai"]
    end

    subgraph Conta
        storage["storage.js<br/>save no localStorage"]
        missoes["missoes.js · conquistas.js<br/>objetivos e recompensas"]
        skins["skins.js<br/>trajes"]
        stats["stats.js<br/>números das partidas"]
    end

    subgraph Online
        online["online.js · leaderboard.js<br/>ranking mundial (Supabase)"]
    end

    subgraph Entrada e saída
        input["input.js<br/>teclado, toque, joystick"]
        audio["audio.js<br/>música e efeitos (Web Audio)"]
        haptics["haptics.js<br/>vibração"]
    end

    main --> game
    main --> renderer
    main --> ui
    main --> input
    main --> audio
    main --> storage
    main --> online
    main --> qualidade
    game --> weapons
    game --> spatial
    game --> config
    weapons --> config
    config --> mapas
    renderer --> sprites
    renderer --> cores
    ui --> lore
    ui --> stage
    ui --> missoes
    ui --> skins
```

`utils.js` (contas pequenas, câmera do modo retrato, pose de golpe, abas pelo teclado) é usado por quase todo mundo e ficou fora do desenho para não poluir.

## A regra principal: o jogo não sabe que existe uma tela

`game.js` guarda o estado da partida e só muda números. Ele não toca no `document` nem no canvas. Para avisar que algo aconteceu, ele chama os `events` que o `main.js` entregou no `new Game(...)`: `onSound` (tocar um som), `onLevelUp` (mostrar as cartas) e `onGameOver` (fim da partida). Avisos na tela, como "Cerco das Kitsune!", ficam no próprio estado da partida e o `renderer` desenha.

Isso deixa três coisas possíveis:

- **Testes sem navegador:** `tests/*.test.mjs` cria um `Game`, roda alguns segundos de `update()` e confere o resultado.
- **Simulação de balanceamento:** `tools/balanco.mjs` joga centenas de partidas com um bot, também sem tela.
- **Medição de desempenho:** `tools/desempenho.mjs` desenha com o `canvas` do Node e mede quanto cada quadro leva.

O mesmo vale para os dados: números de heróis, armas, yokais e mapas ficam em `config.js`, e as regras em `game.js` e `weapons.js`. O formato de cada tipo está em [Modelo de dados](MODELO_DE_DADOS.md).

## Um quadro do jogo

```mermaid
sequenceDiagram
    participant RAF as navegador
    participant M as main.js
    participant G as game.js
    participant R as renderer.js
    participant U as ui.js
    RAF->>M: frame(agora)
    M->>M: dt (no máximo 0,05 s) e FPS
    M->>M: qualidade automática
    M->>G: update(dt, input)
    G->>G: herói, spawns, yokais, perigos, armas, projéteis, orbes
    G-->>M: events (onSound, onLevelUp, onGameOver)
    M->>R: render(game)
    M->>U: updateHud(game)
```

Dentro de `game.update` a ordem importa: o herói anda primeiro, os yokais nascem e andam, a grade de vizinhos é refeita, e só então as armas procuram alvos. Por último, `cleanup()` tira do jogo o que morreu.

Quando o herói sobe de nível ou abre um baú, `game.state` deixa de ser `playing`, o `update` para e a `ui` mostra as cartas. A escolha volta por `game.applyChoice()`.

## Onde mexer

| Quero... | Arquivo |
|---|---|
| mudar um número (dano, vida, recarga) | `js/config.js` |
| criar uma arma | `js/config.js` e `js/weapons.js` (passo a passo em [Como criar uma arma](CRIAR_ARMA.md)) |
| criar um yokai ou chefe | `js/config.js` e, se ataca de um jeito novo, `js/game.js` |
| mudar o cenário de um mapa | `js/data/<mapa>.js` |
| mudar um menu ou o HUD | `index.html`, `css/style.css` e `js/ui.js` |
| mudar como algo aparece na partida | `js/renderer.js` |
| guardar algo novo no save | `js/storage.js` (sempre com valor padrão, para saves antigos) |
| um arquivo novo em `js/` | coloque também em `SHELL` no `sw.js`, ou o jogo não abre offline (o teste avisa) |

## Desempenho

- A busca de yokais perto de um ponto usa uma grade (`spatial-hash.js`) em vez de olhar todos.
- Listas de inimigos e projéteis são limpas no lugar (`compact` em `utils.js`), sem criar arrays novos a cada quadro.
- O menu principal é opaco, então o mapa atrás dele não é desenhado.
- `qualidade.js` baixa a resolução e as partículas quando o aparelho não aguenta 60 quadros.

Os números medidos ficam no README, na seção de desempenho.
