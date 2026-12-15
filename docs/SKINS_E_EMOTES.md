# Skins e emotes

A v0.3 trouxe duas coisas que mudam a cara do herói sem mexer no poder dele: **trajes (skins)** e **emotes**. Toda a arte é modelada e renderizada no Blender, no mesmo estilo dos heróis.

## Skins

Cada herói tem **11 trajes**, além do uniforme original, em cinco raridades. A skin só muda a aparência: vida, dano e armas continuam iguais, então ninguém fica mais forte por pagar mais. Quanto mais rara, **mais o personagem muda**:

| Raridade | Cor na loja | Preço | O que muda | Por herói |
| --- | --- | --- | --- | --- |
| Comum | cinza | 1.000 | só as cores da roupa | 3 |
| Incomum | verde | 3.000 | cores e bordado: brasão, faixa cruzada, gola e punhos | 2 |
| Rara | azul | 8.000 | um acessório de personalidade: máscara, chifres, orelhas, chapéu, flores | 2 |
| Épica | roxo | 20.000 | **outra roupa**: armadura, capa, fitas, laço gigante, mãos que brilham, aura | 2 |
| Lendária | dourado | 60.000 | **outro personagem**: caudas, asas, halos, círculo de selo no chão, aura de fogo e armadura completa | 2 |

As moedas são as mesmas do Dojo, ganhas nas partidas. Comprar um traje já o veste.

Os preços são altos de propósito: as skins são a meta de longo prazo. Todas somam 555.000 moedas, contra 28.000 do Dojo inteiro. Uma partida rende de 300 a 600 moedas no começo e cerca de 2.000 com o Dojo completo (medido por simulação com `npm run balanco`), então a primeira skin comum sai em 2 ou 3 partidas e uma lendária pede dezenas.

| Herói | Comuns | Incomuns | Raras | Épicas | Lendárias |
| --- | --- | --- | --- | --- | --- |
| Akari | Yuki, Matcha, Kaki | Asagi, Kurenai | Kitsune, Oni | Tsukikage, Hanabi | **Kyūbi** (nove caudas), **Raijin** (asas de raio) |
| Daichi | Shiro, Midori, Murasaki | Ai, Kinpaku | Rōnin, Aka-Oni | Yoroi, Shiro-Yoroi | **Shōgun** (ouro e sol), **Shura** (general demônio) |
| Yumi | Yuki, Momo, Matcha | Tsuki, Umi | Kitsune, Miko | Tsukuyomi, Sakura-hime | **Tenjō** (dama celestial), **Amaterasu** (deusa do sol) |

### A loja

**Menu → Guarda-roupa**, no estilo de lojas de personagens: heróis na esquerda, o traje escolhido em tamanho grande no centro (ele olha para o ponteiro do mouse) e a lista de trajes na direita, com a cor da raridade. Clicar num traje só o mostra; o botão do centro compra ou veste. O save guarda `ownedSkins` (o que você tem) e `skins` (o que cada herói veste).

### Como a arte é feita

As skins são montadas a partir de **módulos** (`tools/blender/skins_mods.py`), peças que servem para qualquer herói: `armadura`, `kabuto` (elmo com crista de lua, chifres ou sol), `capa`, `fitas`, `asas`, `caudas`, `orelhas`, `mascara` (oni ou kitsune), `chifres`, `kasa`, `halo`, `sol_atras`, `aura` (esferas, chamas ou pétalas em órbita), `circulo_chao`, `luz_maos`, `mon` (brasão), `tasuki`, `acabamento`, `laco_obi`, `flores` e `cachecol`. Tecidos, caudas e asas balançam parados e voam para trás correndo.

- Cada skin é uma entrada em [tools/blender/skins_data.py](../tools/blender/skins_data.py): as cores (`palette`, que depende do herói), as cores dos acessórios (`fx`) e a lista de módulos (`mods`).
- `python3 tools/gerar-skins.py` renderiza todas (ou só as ids que você passar) e monta, em `assets/sprites/heroes/<herói>/skins/<id>/`, os arquivos `idle.png`, `run.png`, `menu.webp` e `emotes.png`, no mesmo formato da arte original.
- Nome, raridade, preço e descrição que o jogo mostra ficam em `SKINS` e `SKIN_RARITIES` no [config.js](../js/config.js). As regras (comprar, vestir) ficam em [js/skins.js](../js/skins.js), sem tela. Os testes (`tests/skins.test.mjs`) conferem as 11 por herói, a contagem por raridade, que o `config.js` e o `skins_data.py` listam as mesmas skins e que todos os arquivos de arte existem.

Para criar uma skin nova: uma entrada em `skins_data.py`, uma linha em `SKINS` e `python3 tools/gerar-skins.py <id>`.

## Emotes

Quatro emotes, com **Z X C V** no computador ou o botão ☺ na tela do celular:

| Tecla | Emote | Pose do herói | Ícone |
| --- | --- | --- | --- |
| Z | Olá | acena | coração |
| X | Comemorar | pula com os braços para cima | estrela |
| C | Reverência | inclina o tronco | flor de sakura |
| V | Desafio | punhos erguidos, peito aberto | chama |

O herói faz a pose de frente por 1,5 segundo e o ícone sobe sobre a cabeça. **Andar cancela o emote.** Em pausa ou nas telas de escolha ele não toca.

- A pose é arte do Blender: `emotes.png` (6 quadros x 4 emotes) em cada pasta de herói e de skin, então o emote sempre usa o traje vestido. Poses em `emote_pose()` no `herois.py`.
- Os ícones saem de [tools/blender/emotes.py](../tools/blender/emotes.py) para `assets/sprites/emotes/`.
- `python3 tools/gerar-skins.py --emotes` refaz a folha de todos os uniformes e skins.
- Sem a imagem da pose, o herói só mostra o ícone.

## Para o online

Os emotes foram feitos pensando no modo cooperativo (v0.3 online, ainda em planejamento): é só mandar o id do emote pela rede e cada tela desenha a pose do amigo. Veja [V0_3_ONLINE.md](V0_3_ONLINE.md).
