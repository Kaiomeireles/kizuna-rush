# Som e música

Todo o som do Kizuna Rush é gerado por código com a Web Audio API (`js/audio.js`): não há arquivos de áudio. Isso deixa o jogo leve e permite variar cada som um pouco, para não soar sempre igual.

## Música, uma por mapa

A trilha de batalha muda com o mapa e fica mais rápida e cheia conforme a partida avança (camadas entram com a intensidade).

| Mapa | Música | Clima |
| --- | --- | --- |
| Neo-Tóquio · Asakusa | **Chuva de Neon**: synthwave em lá menor, com pad, baixo pulsante, arpejo, bateria eletrônica e melodia pentatônica. 112 → 144 bpm | zumbido de cidade, trovão distante, hovercars passando (sem som de chuva contínuo: o ruído chiava) |
| Kyoto · Mil Portões | **Mil Portões**: koto, flauta shakuhachi com vibrato, bordão, sino de templo e taiko lento, em escala hirajoshi. 78 → 108 bpm | vento no bambu, grilos, gotas d'água, sino do templo |
| Pátio da Academia | **Dojo**: taiko em marcha, riff de shamisen, hyoshigi (estalo de madeira) e flauta ao fundo. 98 → 136 bpm | brisa, sininhos de vento (furin), pássaros |

O menu tem a sua trilha calma, de koto e bordão.

## Efeitos

- **Armas:** a shuriken é um assobio fino de metal, a katana tem o corte e o "shing" do aço cantando, o ofuda é papel balançando com um sininho de talismã, a Kusarigama tem estalos de corrente e o zumbido da foice, e o taiko tem pele e corpo.
- **Passos:** cada herói tem o seu, e cada piso acrescenta o dele. Akari é leve e rápida; Daichi é pesado, com a armadura tilintando; Yumi anda de geta, com dois toques de madeira. Em Asakusa o chão é molhado (respingo), em Kyoto é cascalho (grãos estalando) e no Pátio é pedra (tique limpo).
- **Yokais:** a Kitsune some numa fumaça e reaparece com um sininho; o onigiri pequeno tem um "plim" curto.
- Os sons repetidos têm uma variação aleatória pequena e um tempo mínimo entre dois iguais (`COOLDOWNS`), para a horda não virar ruído.

## Como adicionar

- **Um efeito:** acrescente uma função em `EFFECTS` e chame `game.sound('nome')`. Use `a.tone`, `a.noise`, `a.pluck`, `a.bell`, `a.flute`, `a.kick`, `a.snare`, `a.hat`, `a.clack` ou `a.drum`.
- **Um mapa novo:** crie a função da música (como `neonRain`) e coloque em `BATTLE_MUSIC`, o clima em `AMBIENCE`, e o `surface` do mapa em `MAPS` (`wet`, `gravel` ou `stone`).

## Como foi testado

`tests/som.test.mjs` roda todos os efeitos, passos, músicas (por minutos, em várias intensidades) e climas com um contexto de áudio de mentira, para garantir que nada quebra. Os níveis foram medidos num `OfflineAudioContext` no navegador (sem estouro nem valores inválidos). **Ninguém ouviu o resultado ainda**: o timbre e o equilíbrio de volume entre música, clima e efeitos pedem ouvido humano, e é natural ajustar depois.
