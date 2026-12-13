# Menu e seleção

O menu é HTML e CSS (`index.html`, `css/style.css`) com o motor de animação `js/menu-stage.js`, que desenha em canvas os **mesmos sprites do jogo** (heróis e yokais). Nenhuma arte nova foi necessária, só miniaturas dos mapas.

## O que tem na tela

- **Palco:** o herói escolhido em tamanho grande, sobre um anel de luz na cor dele. Ele vira para o mouse (ou o dedo) nos 8 sentidos e, quando você troca de herói, entra correndo e depois fica parado.
- **Ficha:** descrição, cinco barras (vida, velocidade, dano, alcance e ritmo, comparadas entre os heróis), a arma inicial e o especial. O botão **Jogar** fica dentro da ficha.
- **Retratos:** à esquerda, um por herói, animados. O escolhido acende na cor dele.
- **Mapas:** cartas com a foto de cada mapa. O fundo do menu é a foto do mapa escolhido, desfocada.
- **Celular:** o palco vem primeiro, depois os retratos e a ficha, e o Jogar fica fixo embaixo.

## Como adicionar

- **Um herói novo:** basta entrar em `HEROES` e em `SPRITES.heroes` (com os sprites `idle.png` e `run.png`). A ficha, o retrato e o palco aparecem sozinhos.
- **Um mapa novo:** entre em `MAPS` e gere a miniatura com `magick assets/maps/<id>.png -resize 640x480^ -gravity center -extent 640x480 -quality 80 assets/maps/mini/<id>.jpg` e o fundo desfocado com `magick assets/maps/mini/<id>.jpg -resize 320x240 -blur 0x4 -modulate 90,120 -quality 72 assets/maps/fundo/<id>.jpg`. Um teste avisa se faltar.

## Desempenho

O menu não usa `filter: blur`, `backdrop-filter` nem animação de `box-shadow`, que o navegador refaz a cada quadro e deixam tudo lento. O fundo já vem desfocado no arquivo, o anel do herói pulsa só pela opacidade e o jogo para de desenhar o mapa atrás do menu principal, que é opaco.

`tests/menu.test.mjs` confere que todo id usado pelo JavaScript existe no HTML (para um botão não morrer calado), que as miniaturas e a arte dos heróis existem e que a direção do herói segue o ponteiro.
