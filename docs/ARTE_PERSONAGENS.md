# Arte dos personagens

Como os modelos 3D dos heróis viram os desenhos que aparecem no jogo. O Kizuna Rush roda em **Canvas 2D**, então o modelo 3D não entra no jogo: ele é **renderizado em sprites** (imagens) uma vez, fora do jogo, e o jogo só mostra os quadros certos.

```
modelo 3D  ->  render de 8 direções x N quadros  ->  PNG por animação  ->  jogo
(Blender)       (câmera ortográfica fixa)            (assets/sprites)
```

Vantagem: o jogo continua leve (roda em celular e no GitHub Pages) e você pode caprichar no 3D sem custo para quem joga.

## Regras de originalidade

- Os heróis são criações do projeto (veja [PERSONAGENS.md](PERSONAGENS.md)). Nada de copiar visual de personagem de anime, jogo ou filme.
- Modelos, rigs e animações de fora (Mixamo, Sketchfab, pacotes pagos) só entram se a licença permitir uso em jogo publicado. Anote a origem e a licença no pull request.

## Formato dos arquivos

| Item | Valor |
| --- | --- |
| Pasta | `assets/sprites/heroes/<id do herói>/` (`akari`, `daichi`, `yumi`) |
| Arquivos | `idle.png` e `run.png` |
| Tamanho do quadro | **128 × 128 px**, fundo **transparente** |
| Colunas | quadros da animação, da esquerda para a direita |
| Linhas | 8 direções, de cima para baixo: **leste, sudeste, sul, sudoeste, oeste, noroeste, norte, nordeste** |
| `idle.png` | 4 quadros, 6 por segundo → imagem de **512 × 1024** |
| `run.png` | 6 quadros, 12 por segundo → imagem de **768 × 1024** |

Os números vivem em `SPRITES` no [config.js](../js/config.js). Se quiser mais quadros, mude lá e aqui juntos.

A ordem das direções é no sentido horário visto de cima, igual à tela do jogo: leste é para a direita, sul é para baixo.

## Gerar pelo script

Os três primeiros heróis foram feitos por [tools/blender/herois.py](../tools/blender/herois.py), que modela, anima e renderiza tudo sem abrir o Blender. Para refazer ou ajustar (cores, proporções, acessórios, câmera no topo do arquivo):

```bash
blender -b -P tools/blender/herois.py -- all /tmp/quadros
```

Depois monte com o `magick montage` da etapa 5. A câmera usa inclinação de 60° a partir da vertical.

## Como fazer cada personagem

### 1. Modelar

- **Poucos polígonos** (de 3 mil a 10 mil triângulos). O render é feito uma vez, mas silhueta limpa importa mais que detalhe.
- **Silhueta que se lê pequena.** No jogo o herói tem cerca de 76 px de altura. Cabelo, faixa na testa e arma devem aparecer mesmo assim.
- **Cor principal do herói** na roupa, para combinar com o brilho e a interface: Akari `#ff4d8d`, Daichi `#ffb020`, Yumi `#7c5cff`.
- Posição de referência: o herói **olhando para o leste (+X no Blender)**, pés no chão (Z = 0), centro da base na origem.

### 2. Animar

- **idle:** respirar e balançar de leve (4 quadros em laço).
- **run:** ciclo de corrida completo (6 quadros em laço, o último volta ao primeiro sem pulo).
- Para ficar no ritmo do jogo, a corrida deve ser rápida e curta, como a de um ninja ou estudante a caminho da aula.

### 3. Câmera e luz (Blender)

1. Câmera **ortográfica**, inclinada de **50° a 60°** (olhando de cima, como o jogo). Ela **não gira**.
2. Fundo transparente: *Render Properties → Film → Transparent*.
3. Resolução do render: **128 × 128**. Enquadre para o herói ocupar uns 80 px de altura, com os pés em **cerca de 85% da altura** do quadro (o jogo assume isso em `feetAt`).
4. Luz principal vinda de cima e um pouco do norte-oeste, **igual em todas as direções**. Se a luz girar junto com o modelo, o herói parece piscar ao virar.
5. Contorno escuro fino (*Freestyle* ou *Solidify* invertido) ajuda o herói a se destacar do cenário rosa e roxo.

### 4. Renderizar as 8 direções

Gire o **modelo** (não a câmera) em volta do eixo Z, **sentido horário visto de cima**:

| Linha | Direção | Rotação Z do modelo |
| --- | --- | --- |
| 0 | leste | 0° |
| 1 | sudeste | −45° |
| 2 | sul | −90° |
| 3 | sudoeste | −135° |
| 4 | oeste | −180° |
| 5 | noroeste | −225° |
| 6 | norte | −270° |
| 7 | nordeste | −315° |

Para cada direção, renderize todos os quadros da animação. Nomeie assim, para a montagem sair na ordem certa:

```
run_d0_f0.png  run_d0_f1.png ... run_d0_f5.png
run_d1_f0.png  ...
```

### 5. Montar a imagem final

Com [ImageMagick](https://imagemagick.org) (`brew install imagemagick`), dentro da pasta dos quadros:

```bash
magick montage run_d*_f*.png -tile 6x8 -geometry 128x128+0+0 -background none run.png
```

Troque `6x8` por `4x8` e `run` por `idle` para a outra animação. O `montage` ordena os nomes e preenche linha por linha, então `d0` vira a primeira linha.

### 6. Conferir

```bash
npm start
```

Abra `/tools/sprites.html?hero=akari`. O visualizador:

- confere o tamanho de cada arquivo (verde ✓ ou vermelho ✗ com o esperado);
- toca `idle` e `run` nas 8 direções ao mesmo tempo, com a direção atual destacada.

Olhe com atenção: o corpo tem de apontar para o lado certo em cada linha, o ciclo da corrida não pode dar um pulo ao reiniciar, e os pés devem ficar no mesmo lugar do quadro em todas as direções.

### 7. Colocar no jogo

1. Coloque os PNGs em `assets/sprites/heroes/<id>/`.
2. Adicione o id em `SPRITES.heroes` no [config.js](../js/config.js), por exemplo `heroes: ['akari']`.
3. Abra o jogo e escolha o herói. Sem o id na lista (ou sem os arquivos), o jogo usa o círculo de antes, então dá para entregar um herói de cada vez.

Siga o fluxo do [CONTRIBUTING.md](../CONTRIBUTING.md): uma branch por herói (`feature/sprites-akari`) e commits como `feat: sprites da Akari (idle e correr)`.

## Yokais

Os yokais usam o mesmo formato (128 × 128, 8 direções, fundo transparente), mas só têm a animação **`move`**: 6 quadros, 10 por segundo, arquivo de **768 × 1024** em `assets/sprites/yokai/<id>/move.png` (`hitodama`, `kappa`, `karakasa`, `oni`, `gashadokuro`). Eles olham para o herói.

Gerar pelo script, que usa a mesma câmera e luz dos heróis:

```bash
blender -b -P tools/blender/yokai.py -- all /tmp/quadros-yokai
```

Monte cada um com `magick montage move_d*_f*.png -tile 6x8 -geometry 128x128+0+0 -background none move.png`. O tamanho na tela é o raio do yokai vezes `YOKAI_SPRITES.scale` no [config.js](../js/config.js); ajuste lá se um yokai parecer pequeno ou grande. Sem o arquivo, o yokai continua com o círculo.

A **Jorōgumo** já tem modelo (`build_jorogumo` em `tools/blender/yokai.py`) e está em `YOKAI_SPRITES.pending` no config.js, então o jogo desenha uma aranha simples no lugar. Depois de renderizar com `blender -b -P tools/blender/yokai.py -- jorogumo saida/jorogumo` e montar o `move.png`, tire `'jorogumo'` dessa lista.

A **Rokurokubi** está no mesmo caso: modelo pronto (`build_rokurokubi`, moça de quimono lilás com o pescoço em curva que balança como cobra) e na lista `pending`, então o jogo desenha um círculo com 首 e o pescoço do golpe por cima. Renderize com `blender -b -P tools/blender/yokai.py -- rokurokubi saida/rokurokubi`, monte o `move.png` e tire `'rokurokubi'` da lista. O pescoço esticado do golpe continua desenhado pelo renderer, então o sprite só precisa do andar.

A **Ōmukade**, chefe do canal de Dōtonbori, também: modelo pronto (`build_omukade`, centopeia cor de ferrugem com presas douradas e oito gomos que ondulam da cabeça até a cauda) e na lista `pending`, então o jogo desenha uma centopeia simples. Renderize com `blender -b -P tools/blender/yokai.py -- omukade saida/omukade`, monte o `move.png` e tire `'omukade'` da lista. O corpo é comprido, então confira no preview se a cauda cabe no quadro de 128 px; se não couber, diminua `root.scale` em `build_omukade`.

## Peso dos arquivos

Cada PNG deve ficar abaixo de uns **300 KB**. Passe por `oxipng` ou `pngquant` se passar disso. O jogo baixa tudo antes de usar o herói e roda no celular.

## O que vem depois

- Animação de ataque e de dano (hoje o dano é um clarão branco sobre o sprite).
- Animação de ataque dos yokais e do Gashadokuro (hoje só andam).
