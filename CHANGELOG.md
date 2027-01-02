# Changelog

Tudo que muda no Kizuna Rush fica registrado aqui. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões seguem o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

Até a 1.0, cada versão é uma demo com nome de yokai. Mudanças de balanceamento ficam explicadas nas [notas de atualização](PATCH_NOTES.md).

## [Não lançado]

### Adicionado
- **Chefe Ōmukade** (蜈): centopeia do canal de Dōtonbori, com 8.500 de vida. Alterna três ataques que avisam no chão: um cerco de nove marcas em volta do herói com uma saída só, uma investida em fila do chefe até depois do herói que explode da cabeça para a cauda, e um chamado de quatro kappa com uma marca sob o herói. Com metade da vida, ataca mais rápido. Fecha a noite em Dōtonbori (7:30 e 9:10). Modelo em `tools/blender/yokai.py` (`build_omukade`); até o `move.png` existir, o jogo desenha uma centopeia simples. Testes em `tests/omukade.test.mjs`.
- **Tecla B no `?dev`:** chama um chefe perto do herói, um de cada vez, para testar ataques e arte. A partida vira teste e não conta para ranking, missões, conquistas, recorde nem para abrir mapas. Testes em `tests/chefe-de-teste.test.mjs`.
- **Mapa 3, Canal de Dōtonbori (Osaka), em prévia:** só aparece com `?dev` no endereço e não conta para missões, conquistas e ranking até o chão ser renderizado. Cena do Blender em `tools/blender/dotonbori.py`; detalhes em [docs/MAPAS.md](docs/MAPAS.md). Testes em `tests/dotonbori.test.mjs`.
- **Regra de água** para mapas com canal: buracos na zona da regra (as pontes), yokais que nadam com velocidade própria (o kappa) e cor do aviso por mapa. Testes em `tests/regra-agua.test.mjs`.
- `tools/blender/dados.py`: os dados de um mapa (`js/data/<mapa>.js`) agora saem com o Python comum, sem o Blender.
- **Resumo da build** na tela de fim de partida: ícones das armas e passivas com o nível num selo; arma evoluída com borda dourada e estrela.
- **Joystick fixo no canto** (celular): botão "Joystick: livre/fixo" no menu, só em tela de toque. Fixo, ele fica no canto de baixo à esquerda e só a metade esquerda da tela comanda ele. O save ganhou `fixedJoystick`. Testes em `tests/joystick.test.mjs`.
- **Ícone do app e manifesto** (`manifest.webmanifest`, `assets/icons/`): "Adicionar à tela inicial" instala o jogo com ícone, nome e tela cheia. Testes em `tests/manifesto.test.mjs`.
- **Passiva Armadura de Bambu:** -6% do dano que ainda passa, por nível (até 5). Soma com a Couraça de Bambu do Dojo sem chegar a 100%. Ícone gerado por `tools/icones/bambu.py`.
- **Evolução da Kusarigama, Corrente de Ryūjin:** Kusarigama no nível 5 com a Armadura de Bambu. Cinco foices de jade maiores (raio 22), 52 de dano, alcance 340, recarga 1,05 s e corrente que brilha. Ícone gerado por `tools/icones/ryujin.py`. Testes em `tests/bambu.test.mjs`.
- **Missões diárias** (`js/missoes.js`): três por dia, sorteadas pela data e iguais para todos, renovam à meia-noite do aparelho e pagam moedas na hora. Botão Missões no menu com selo de progresso, tela própria e aviso no fim da partida. O save ganhou `missions`. Partidas no Pátio da Academia não contam. Testes em `tests/missoes.test.mjs`.
- **Conquistas** (`js/conquistas.js`): 20 objetivos permanentes, de 25 a 300 moedas cada, pagos uma vez. Ficam listados embaixo das missões, as feitas primeiro e com a data. As da partida aparecem num aviso no alto da tela na hora em que saem. A partida passou a contar baús abertos, especiais usados e dano levado; o save ganhou `achievements` e `heroWins`. Partidas no Pátio da Academia não contam. Testes em `tests/conquistas.test.mjs`.
- **Jogar sem internet** (`sw.js`): um service worker guarda o jogo depois da primeira visita. O código vem da rede primeiro, para cada atualização chegar na hora; arte e som saem da cópia guardada e se atualizam em segundo plano. O ranking mundial não passa pelo cache. Testes em `tests/offline.test.mjs`.
- **Ficha do herói:** aba Heróis na enciclopédia, com a história e os números de cada um (partidas, vitórias, abates, tempo jogado, melhor tempo e maior nível). O link "Ficha do herói" no menu abre a aba já no herói escolhido. O save ganhou `heroStats`, que conta a partir desta versão. Testes em `tests/herois-estatisticas.test.mjs`.
- **Regra especial de Kyoto, corredores dos torii:** entre as pernas dos portões o herói corre 20% mais rápido e os yokais (fora os chefes) andam 30% mais devagar. O chão do corredor brilha em laranja, a primeira entrada da partida mostra um aviso, e a regra aparece no card do mapa e na enciclopédia. Dados em `rule` do mapa (`js/config.js`). Testes em `tests/regra-torii.test.mjs`.
- **Cores para daltonismo** (`js/cores.js`): botão "Cores: padrão/daltonismo" no menu. No modo daltonismo (paleta Okabe-Ito) cura e vida cheia ficam azuis, e dano, vida baixa e aviso de explosão ficam laranja; o menu troca o verde e o vermelho pelas mesmas cores. Os sinais de + e − nos números e o anel tracejado do aviso continuam como pista além da cor. O save ganhou `colorMode`. Testes em `tests/cores.test.mjs`.
- **Pétalas reagem aos golpes:** abates e críticos empurram para longe as pétalas que caem pela tela; chefe derrotado espalha de mais longe. Testes em `tests/petalas.test.mjs`.
- **Chefe Jorōgumo** (蜘): aranha de Kyoto com 7.000 de vida. Alterna três ataques que avisam no chão: um leque de quatro teias que deixam o herói a 45% da velocidade por 5 s, uma rede que cai onde o herói vai estar e prende por 1,1 s com 16 de dano, e um chamado de quatro kitsune com teia sob o herói. Com metade da vida, ataca mais rápido. Kyoto passou a ter Gashadokuro aos 3:30 e 7:30 e Jorōgumo aos 5:30 e 9:10. O modelo está em `tools/blender/yokai.py`; até o `move.png` existir, o jogo desenha uma aranha simples (`YOKAI_SPRITES.pending`). Testes em `tests/jorogumo.test.mjs`.
- **Ajuste automático de qualidade** (`js/qualidade.js`): quando a média passa de 20 ms por quadro por 2 s, o jogo baixa a resolução e as partículas de fundo um nível (alta, média, baixa); com folga por 10 s, sobe de novo, e um nível que já pesou espera o dobro antes de voltar. O contador de FPS mostra o nível quando não está no máximo. Testes em `tests/qualidade.test.mjs`.
- **Modo retrato:** com o celular em pé (tela com menos de 640 de largura), a câmera se afasta para mostrar pelo menos 640 pontos de mundo na largura, com zoom mínimo de 0,55. Os yokais nascem fora dessa visão maior; HUD, joystick e pétalas ficam no tamanho da tela. Função `viewZoom` em `js/utils.js`. Testes em `tests/retrato.test.mjs`.
- **Medição de desempenho** (`npm run desempenho`, `tools/desempenho.mjs`): custo da lógica e do desenho de um quadro com 100, 300 e 600 yokais, em paisagem e em retrato. Resultado no README.
- **Guia "como criar uma arma nova"** em [docs/CRIAR_ARMA.md](docs/CRIAR_ARMA.md).
- **Reação ao golpe** (`hurtPose` em `js/utils.js`): quem apanha achata, alarga e inclina por um instante, além de piscar. Yokais balançam menos que o herói e chefes menos ainda; com `prefers-reduced-motion` não há pose. Os tempos do golpe viraram `HURT_TIME` e `HIT_FLASH`. Testes em `tests/animacao.test.mjs`.
- **Acessibilidade dos menus:** abas da Enciclopédia e do Ranking com setas, Home e End (só a aba escolhida entra no Tab); subir de nível, pausa e fim de jogo são `role="dialog"` com `aria-modal` e título; ao abrir uma tela o foco vai para o título dela. Testes em `tests/acessibilidade.test.mjs`.
- **Lint no CI:** `eslint.config.mjs` no repositório, `npm run lint` e um passo no workflow de testes.
- **Página Novidades** (`js/novidades.js`): botão no rodapé do menu com o resumo de cada atualização, da mais nova para a mais antiga, e link para as notas completas. Um ponto no botão avisa quando há atualização que a pessoa ainda não abriu; o save ganhou `newsSeen`. Testes em `tests/novidades.test.mjs`.
- **Prettier no CI:** `.prettierrc.json`, `npm run format` e `npm run format:check`, com um passo no workflow de testes. O código foi formatado uma vez, sem mudar nenhuma regra.
- **Documentação da arquitetura** em [docs/ARQUITETURA.md](docs/ARQUITETURA.md), com o diagrama dos módulos e o caminho de um quadro.
- **Modo Desafio** (`js/desafio.js`): cartão "Desafio da semana" no menu, com uma partida em Asakusa sem Ameaça e uma de seis regras, que gira toda segunda (semana ISO do aparelho, igual para todos). A primeira vitória da semana paga +200 moedas; o save ganhou `challenge` com o melhor tempo da semana. Partidas de desafio não entram nos rankings nem abrem mapa ou Ameaça. `Game` recebe `{ challenge }` como quinto parâmetro. Testes em `tests/desafio.test.mjs`.
- **Desafio à vista na partida:** selo com o kanji e "Desafio" no HUD e as regras da semana na tela de pausa.
- **Cores de aura** (`js/auras.js`): caixa "Cor da aura" no Dojo para escolher a cor do anel e do brilho embaixo do herói. Cada faixa do Dojo abre uma cor, da branca ao carmim da Faixa Preta; só muda a aparência. O save ganhou `aura`. Testes em `tests/auras.test.mjs`.
- **Yokai Rokurokubi** (首): anda devagar e, com o herói a até 230, para e mostra uma linha tracejada de aviso por 0,7 s; depois estica o pescoço 260 em linha reta. Acerta uma vez por bote (10 de dano, que sobe com a partida e a Ameaça). Entra em Kyoto a partir de 4:40. Arte ainda pendente (`YOKAI_SPRITES.pending`). Testes em `tests/rokurokubi.test.mjs`.
- **Simulação** (`tools/balanco.mjs`): o bot desvia da linha do pescoço e o relatório de dano conta o golpe para a Rokurokubi.
- **Modelo da Rokurokubi** (`build_rokurokubi` em `tools/blender/yokai.py`): quimono lilás e pescoço de seis juntas que balança no andar. Falta renderizar; como fazer está em `docs/ARTE_PERSONAGENS.md`.
- **Retrospectiva de 2026** (`docs/RETROSPECTIVA_2026.md`): o balanço do primeiro mês.
- `tools/balanco.mjs` aceita um desafio como sexto argumento.

### Alterado
- **Dōtonbori (prévia) mais justo no começo da noite:** a Rokurokubi entra às 4:40 (era 3:20), o primeiro Gashadokuro tem 20% da vida (era 25%) e o cerco de Oni traz 12 (eram 16). Vitórias na simulação: de uns 25% para uns 32%.
- **Balanceamento:** o Gashadokuro dos 9:10 em Asakusa tem 1,2x de vida em vez de 1,4x. Detalhes nas [notas de atualização](PATCH_NOTES.md).

### Corrigido
- No modo daltonismo, a linha de aviso do Tengu e da Rokurokubi, a borda de vida baixa e o clarão de golpe continuavam vermelhos; agora seguem a paleta (laranja). Testes em `tests/avisos-cores.test.mjs`.
- O teste das pétalas falhava de vez em quando: um golpe crítico anotava um impacto mais fraco no mesmo lugar antes do abate.
- Logo depois de uma atualização, o navegador podia juntar um arquivo de código novo com outro ainda guardado (o GitHub Pages deixa o código 10 minutos no cache). O service worker agora confere cada arquivo de código com o servidor, e o laço do jogo aguenta um renderer antigo.
- Com o botão Missões, o contador de moedas do menu caía para uma segunda linha em telas de computador; o espaço entre os botões ficou menor.
- README e `docs/MAPAS.md` diziam que os chefes vinham aos 5 e aos 9 minutos; são quatro, aos 3:30, 5:30, 7:30 e 9:10.

## [0.3.0] Tengu 天狗, trajes e emotes - 2026-12-15

Atualização da demo Tengu: **33 trajes** para os três heróis numa loja nova, **emotes**, **ranking mundial por mapa e Ameaça** e um **Dojo reformulado**. O modo cooperativo online ficou para a próxima. As notas estão em [PATCH_NOTES.md](PATCH_NOTES.md).

### Adicionado
- **Skins:** 33 trajes japoneses, 11 por herói, em cinco raridades (comum, incomum, rara, épica e lendária), de 1.000 a 60.000 moedas. Só mudam a aparência. Montadas no Blender a partir de módulos (`tools/blender/skins_mods.py`, `skins_data.py`) e geradas por `tools/gerar-skins.py`. Épicas e lendárias usam quadro 1,5x maior para caber asas, caudas e halos. Regras em `js/skins.js`; documentação em [docs/SKINS_E_EMOTES.md](docs/SKINS_E_EMOTES.md).
- **Guarda-roupa:** loja estilo DBD no menu (herói à esquerda, traje em destaque no centro, lista com cor de raridade à direita).
- **Emotes:** Z X C V (ou o botão ☺): acenar, comemorar, reverência e desafio, com pose do Blender e ícone (coração, estrela, sakura, chama) sobre a cabeça.
- **Faixas do Dojo:** do branco ao preto, pelo progresso dos treinos.
- **Ranking mundial por mapa e Ameaça:** filtros na tela do ranking e posição calculada entre quem jogou o mesmo mapa e a mesma Ameaça. Apelido com palavrão vira "Anônimo" (`js/nomes.js` e no banco), e aparece "Top 10 da semana!" ao entrar nele.
- **Ranking mundial ligado:** o jogo agora envia as partidas ao Supabase (projeto `kizunarush`) e mostra a aba "Esta semana". Antes só funcionava o ranking do aparelho. Plano da v0.3 em [docs/V0_3_ONLINE.md](docs/V0_3_ONLINE.md).

### Alterado
- **Dojo:** o custo de cada nível agora cresce 60% (antes era linear), com preços redondos: de 24.000 para 28.000 moedas no total.

## [0.2.5] Kappa 河童, baú dourado - 2026-12-15

Atualização da demo Kappa: chefes derrotados soltam um **baú dourado** com recompensas raras, Asakusa ganha a **horda de almas** aos 7:00 e a tela de ranking mostra as **estatísticas totais** de quem joga. As notas estão em [PATCH_NOTES.md](PATCH_NOTES.md).

### Adicionado
- **Baú dourado:** cada chefe derrotado solta um baú que fica parado no chão (o ímã não puxa). Ao pegar, o herói escolhe 1 entre 3 recompensas raras: Forja Sagrada (+2 níveis na arma mais fraca), Banquete (vida cheia), Tesouro do Chefe (+40 moedas) ou Laço Pleno (especial cheio). O baú não gasta nível. Valores em `CHEST` e `CHEST_REWARDS` (`js/config.js`); testes em `tests/bau.test.mjs`.
- **Estatísticas totais** no alto da tela de ranking: partidas, vitórias, abates, chefes derrotados e tempo jogado. O save ganhou o campo `totals`; quem já jogava recebe os totais montados do histórico do aparelho. Testes em `tests/estatisticas.test.mjs`.
- **Horda de almas (7:00)** em Asakusa e no Pátio: 40 Hitodama chegam todas do mesmo lado, em fileiras, em vez de fechar um círculo. O lado sai entre os que têm espaço livre na arena. Eventos com `kind: 'horde'` usam esse formato; testes em `tests/horda.test.mjs`.

### Alterado
- **Dojo:** o custo de cada nível agora cresce 60% (antes era linear), com preços redondos: 24.000 → 28.000 moedas no total.
- **Baú dourado em arte 3D**, modelado no Blender (`tools/blender/bau.py`): caixa laqueada, tampa em meia-lua, ouro e trava. Arquivos `assets/sprites/itens/bau.png` (no chão) e `bau-aberto.png`; sem a imagem o jogo usa o desenho simples de antes. `js/sprites.js` ganhou `loadChest` e `drawChest`.
- **Dojo**: quando faltam moedas para um treino, o botão mostra quantas (`faltam N`) ao lado do preço.

### Corrigido
- A seção 0.2.4 deste changelog listava a vibração duas vezes.
- Dois testes falhavam de vez em quando por sorte (Trevo de Inari e as ondas de Kyoto). Agora dão sempre o mesmo resultado.
- Leitor de tela: o botão de treino do Dojo lê "Treinar por 25 moedas, faltam 21" em vez de juntar os números.

## [0.2.4] Kappa 河童, Dojo completo - 2026-12-13

Atualização da demo Kappa: o Dojo cresce de 6 para **21 treinos**, o menu ganha a **Ameaça** para quem já está forte, armas e heróis são rebalanceados, os ícones que ficavam vazios passam a carregar na abertura, e o herói e os números de dano ficam fáceis de ver no meio do neon. As notas de balanceamento estão em [PATCH_NOTES.md](PATCH_NOTES.md) e o Dojo em [docs/DOJO.md](docs/DOJO.md).

### Adicionado
- **Dojo completo:** 21 treinos em 5 caminhos (Corpo, Lâmina, Espírito, Fortuna e Maestria), 96 níveis e 24.015 moedas, com pré-requisitos, barra de progresso, ícones novos (amuletos *omamori* feitos no Blender, `assets/sprites/dojo/`) e cartões trancados que dizem o que falta. Treinos novos: Couraça de Bambu, Fôlego do Tigre, Concentração, Golpe Amplo, Olho de Águia, Sabedoria dos Anciãos, Eco do Kizuna, Mestre das Cartas, Segundo Fôlego, Cofre do Dojo, Trevo de Inari, Maestria de cada herói e Faixa Preta.
- **Trocar cartas** (tecla R) na subida de nível, com o treino Mestre das Cartas, e **Segundo Fôlego**: volta uma vez ao morrer.
- **Ameaça (0 a 5):** seletor de dificuldade no menu. Yokais com mais vida, dano e pressa em troca de mais moedas; o próximo nível abre ao vencer no atual. Os campos novos do save são `threat` e `threatCleared` (saves antigos continuam funcionando).
- `tools/balanco.mjs` aceita o Dojo (`nenhum`, `metade`, `tudo` ou `solo:<id>`) e a Ameaça.
- `js/preload.js`: pré-carrega ícones, retratos e fundos na abertura.
- **Vibração no celular** ao tomar dano: um toque curto de 35 ms, no máximo um a cada 250 ms, onde o aparelho permite (Android, na maioria). Código em `js/haptics.js`, testes em `tests/vibracao.test.mjs`.

### Corrigido
- **Ícones vazios** nas cartas, no Dojo e na Enciclopédia: cada imagem só baixava quando a tela abria. Agora baixam todas na abertura, e um teste confere que cada arquivo da lista existe.
- **Cartas de recompensa** (Onigiri e Bolsa de Moedas) agora têm ícone.

### Balanceamento
- 🔺 Akari: vida `88 → 96`. Shuriken, Katana, Tambor Taiko e Ofuda: dano um pouco maior em todos os níveis.
- 🔻 Yumi: vida `105 → 100`, alcance `×1,25 → ×1,20`, ritmo `×0,96 → ×1,00`. Kusarigama: dano dos níveis 4 e 5 `23/28 → 22/26`. Chá Verde (Dojo): `0,3 → 0,15` de vida por segundo.

### Alterado
- **Herói fácil de achar**: sombra escura e um anel pulsando na cor do herói nos pés dele. Nos mapas de neon o sprite se perdia no meio das luzes.
- **Números de dano legíveis**: o número branco do dano normal ganhou contorno escuro, como o do crítico já tinha.

## [0.2.3] Kappa 河童, menu de seleção - 2026-12-12

Atualização da demo Kappa: um menu de verdade, com heróis grandes e animados, e a Enciclopédia, o Dojo e o Ranking refeitos.

### Alterado
- **Enciclopédia, Dojo e Ranking refeitos** no mesmo visual do menu: fundo do mapa, título em destaque, cards com cor por tipo (arma, virtude, evolução, yokai), ícones em medalhões, barra de nível no Dojo e pódio no Ranking. O botão Voltar fica sempre à vista e o topo da tela não é mais cortado.
- **Heróis do menu em alta resolução**: o palco usa uma versão de 288 px feita só para o menu (antes esticava o sprite de 128 px e ficava borrado). A entrada do herói não tem mais transparência.
- **Menos trabalho por quadro**: o palco só redesenha quando o quadro da animação muda, e o jogo não desenha mais o mapa atrás do menu, do Dojo, da Enciclopédia e do Ranking.
- **Menu mais leve**: o jogo não desenha mais o mapa atrás do menu principal, o fundo já vem desfocado no arquivo e o brilho do herói pulsa só pela opacidade, sem blur nem sombra refeitos a cada quadro.
- **Chuva de Asakusa de volta**, mais suave: rumor grave e gotinhas soltas, sem a faixa aguda que chiava.
- **Menu principal refeito** como uma tela de seleção de verdade: o herói escolhido aparece grande e animado num palco, vira para onde o mouse está e entra correndo ao ser trocado; ao lado ficam a ficha (barras de vida, velocidade, dano, alcance e ritmo, arma inicial e especial) e os retratos animados dos três heróis. O fundo e as cores acompanham o herói e o mapa.
- **Cartas de mapa com a foto de cada mapa**; o mapa trancado fica apagado e diz o que falta para liberar.
- **Enciclopédia com arte**: yokais e heróis animados e a foto de cada mapa. Veja [docs/MENU.md](docs/MENU.md).
- No celular o botão **Jogar** fica fixo no pé da tela.

### Removido
- Os sons de passos dos heróis, que soavam mal. Eles voltam se algum dia houver um som melhor.

### Corrigido
- Tirei o som de chuva contínuo de Asakusa, que chiava. O mapa mantém o zumbido da cidade, o trovão e os hovercars.

## [0.2.2] Kappa 河童, som e balanceamento - 2026-12-12

Atualização da demo Kappa: Kitsune justa, mais cura, balanceamento de armas e heróis, e som novo com uma música para cada mapa.

### Alterado
- **Kitsune** reaparece a 260–340 px do herói (antes 150–230), com um aro de aviso e 0,75 s materializando sem dar nem levar dano. Vida e velocidade um pouco maiores para compensar.
- **Balanceamento** de armas, heróis e Tengu: buffs em Ofuda, Taiko, Katana, Kitsunebi, Trovão, Yumi, Akari e Daichi; nerfs em Kusarigama, Shuriken nível 5 e Fūma Tempestade. Veja os números no [PATCH_NOTES](PATCH_NOTES.md).

### Adicionado
- **Som novo**: motor de áudio refeito com reverb e mais instrumentos (corda, sino, flauta, bateria). Sons de arma novos (shuriken, katana, ofuda, Kusarigama, taiko) e sons da Kitsune. Veja [docs/SOM.md](docs/SOM.md).
- **Uma música de batalha para cada mapa**: *Chuva de Neon* (Asakusa), *Mil Portões* (Kyoto) e *Dojo* (Pátio), mais o clima sonoro de cada um (chuva e trovão, vento e grilos, sininhos de vento e pássaros).
- **Onigiri pequeno**: os yokais comuns soltam, de vez em quando, um onigiri que cura só `2` de vida (chance de `0,4%` no Hitodama a `4%` no Oni), e só se o herói não estiver com a vida cheia. Tem som próprio e ícone menor.
- `npm run balanco` (`tools/balanco.mjs`): simulação com bot que escolhe cartas e mostra vitórias por herói, de onde vem o dano e o rendimento de cada arma.

## [0.2.1] Kappa 河童, arenas e lore - 2026-12-12

Atualização da demo Kappa: os três mapas viraram arenas feitas no Blender, o mundo ganhou uma história e as armas e habilidades ganharam arte 3D.

### Adicionado
- **Neo-Tóquio · Asakusa reformulada no Blender**: arena fechada de neon e chuva com praça-mandala, avenidas, canal com pontes, telhados e 8 obstáculos novos (torre holográfica, hovercar, yatai, máquina de venda e mais). Veja [docs/MAPA_ASAKUSA.md](docs/MAPA_ASAKUSA.md).
- **Kyoto reformulada no Blender**: arena de santuário ao entardecer com corredor de portões torii (as pernas bloqueiam, o meio passa), jardim de cascalho, lagos de carpas, floresta de bordo e bambu, cedros sagrados e vagalumes. Veja [docs/MAPA_KYOTO.md](docs/MAPA_KYOTO.md).
- **Pátio da Academia com visual novo**: pedra mais escura, dojo com anel de madeira, filete dourado e oito braseiros acesos, luz de fim de tarde nas lanternas e no sino, tapetes de pétalas sob as sakuras, brilho e vagalumes.
- Base para as arenas feitas no Blender: obstáculos só de enfeite (`solid: false`) ou só de colisão (`draw: false`), margem de muro por mapa, clima por mapa (`ambient`: chuva, névoa ou vagalumes) e `tools/blender/mundo.py`, com as ferramentas de chão, poças de luz e brilho que os mapas dividem.
- Lore do jogo inteiro em [docs/LORE.md](docs/LORE.md): a fenda, a Academia Kizuna, os heróis, as armas, as virtudes, os yokais, os lugares e a trama maior.
- Enciclopédia em abas (Evoluções, Armas, Yokais, Mapas e O mundo) com a história de cada coisa, em `js/lore.js`.
- Arte 3D das armas, renderizada no Blender (`tools/blender/armas.py`): 11 ícones (6 armas e 5 evoluções) e 6 sprites vistos de cima para o que voa na tela. Veja [docs/ARTE_ARMAS.md](docs/ARTE_ARMAS.md).
- Cartas de subida de nível, pausa e Enciclopédia mostram o ícone da arma.
- Arte 3D das habilidades (`tools/blender/habilidades.py`): seis amuletos omamori para as virtudes e os efeitos dos especiais: kunai voando (Akari), onda de corte (Daichi) e selo mágico (Yumi). Veja [docs/ARTE_HABILIDADES.md](docs/ARTE_HABILIDADES.md).
- Mapa de teste **Pátio da Academia**, feito no Blender (`tools/blender/patio.py`): arena fechada de 2048 × 1536 px com pilares, pedras, sino, sakuras, bonecos de treino, lanternas e um lago. O herói e os yokais não atravessam os obstáculos. Veja [docs/MAPA_BLENDER.md](docs/MAPA_BLENDER.md).
- Mapas de teste (`test: true`) não enviam partidas ao ranking do mundo.

### Corrigido
- O jogo não congela mais se um quadro der erro: o laço agenda o próximo quadro antes de tudo e mostra o erro no console uma vez. Uma arma sem comportamento conhecido (por exemplo, por arquivo antigo no cache do navegador) é ignorada em vez de derrubar o jogo.

## [0.2.0] Demo Kappa 河童 - 2026-12-12

Quarta demo: novos yokais, arma nova, evoluções de arma e o primeiro mapa novo, com arte 3D nos personagens e no cenário. Detalhes nas [notas de atualização](PATCH_NOTES.md).

### Adicionado
- Yokai Kitsune: some por meio segundo, sem levar nem causar dano, e reaparece perto do herói.
- Yokai Tengu: para, avisa com uma linha vermelha e mergulha em linha reta e rápido.
- Arma Kusarigama: foice presa a uma corrente que sai, corta e volta; de 1 a 3 foices nos 5 níveis.
- Evoluções de arma: arma no nível 5 mais a passiva certa abrem uma carta dourada. Fūma Tempestade, Lâmina da Aurora, Grande Selo, Nove Chamas e Trovão de Raijin.
- Enciclopédia no menu, com as receitas de evolução e as descobertas.
- Mapas por dados (`MAPS`), seleção de mapa no menu, vitórias e melhor tempo guardados por mapa.
- Mapa Caminho dos Mil Torii (Kyoto), liberado ao vencer em Asakusa, com cenário, paleta, ondas e eventos próprios.
- Arte 3D renderizada no Blender: Akari, Daichi, Yumi, os sete yokais e as peças do cenário de Kyoto (`tools/blender/`).
- Suporte a sprites dos yokais (`assets/sprites/yokai/<id>/move.png`): 8 direções, andar em laço, olham para o herói e piscam em branco ao tomar dano. Yokai sem arte continua com o círculo.
- Suporte a sprites dos heróis: 8 direções, animação de parado e de correr, clarão branco ao tomar dano. Herói sem arte continua com o círculo.
- Visualizador de sprites (`tools/sprites.html`) que confere o tamanho dos arquivos e mostra as animações.
- Guia [docs/ARTE_PERSONAGENS.md](docs/ARTE_PERSONAGENS.md): do modelo 3D ao sprite no jogo.
- Sprites originais da Akari, do Daichi e da Yumi (parado e correr, 8 direções), modelados, animados e renderizados por script no Blender (`tools/blender/herois.py`).
- Sons novos: mergulho do Tengu, corrente da Kusarigama e evolução de arma.

### Mudou
- Kitsune e Tengu entram nas ondas de Asakusa a partir de 1:40 e 3:20.

## [0.1.3] Demo Kodama 木霊 - 2026-12-12

Terceiro ajuste da demo: som, ranking do mundo e mais leitura do que acontece na tela. Detalhes nas [notas de atualização](PATCH_NOTES.md).

### Adicionado
- Som: 21 efeitos e música de fundo gerados por código (Web Audio), sem arquivos de áudio.
- Botão de som no HUD e no menu, e tecla M. A escolha fica salva.
- Ranking do mundo (semana e de sempre) no Supabase, com validação no banco e volta para o ranking do aparelho sem internet. Fica desligado até configurar `js/online-config.js`; veja [docs/RANKING_ONLINE.md](docs/RANKING_ONLINE.md).
- Testes das fórmulas de XP, Dojo, pontuação e semana do ranking (`npm test`), que também conferem se o jogo e o banco do ranking usam as mesmas regras.
- Barra de vida acima do herói, com um rastro claro que mostra quanto o último golpe tirou.
- Golpe crítico: 5% de chance de dano dobrado, com o número maior e em amarelo.
- As cartas de subida de nível entram uma depois da outra. Quem pede menos movimento no aparelho não vê a animação.
- Contador de FPS na tecla F, no canto do HUD. Fica vermelho abaixo de 45 e a escolha fica salva.

### Corrigido
- A semana do ranking agora é contada em UTC, igual ao banco. Antes, no domingo depois das 21h (horário de Brasília), a aba "Semana" do ranking do mundo procurava a semana anterior.

## [0.1.2] Demo Kodama 木霊 - 2026-12-11

Segundo ajuste da demo: mais difícil. Detalhes e motivos nas [notas de atualização](PATCH_NOTES.md).

### Adicionado
- Cerco de yokais: um círculo se fecha em volta do herói, com uma brecha para escapar.
- Quatro chefes em vez de dois, cada um mais forte que o anterior.
- Áreas de perigo no chão: avisam em vermelho, explodem e deixam poça de maldição.
- Ataques do chefe, com avisos no chão e fase de fúria abaixo de 50% de vida.

### Alterado
- Yokais comuns mais rápidos, resistentes e perigosos, e mais ainda com o passar da partida.

## [0.1.1] Demo Kodama 木霊 - 2026-12-10

Primeiro ajuste da demo. Detalhes e motivos nas [notas de atualização](PATCH_NOTES.md).

### Adicionado
- README novo com banner animado, GIFs do jogo, vitrine dos heróis e lista de versões.
- Gerador de GIFs (`npm run gifs`) que grava cenas do jogo de verdade.
- Guia de contribuição por pull request e modelo de pull request.
- Plano de versões: ajustes a qualquer momento nas demos e toda semana no sábado depois da 1.0.
- Aviso visual ao levar dano: o herói pisca, a tela pisca em vermelho e o dano aparece em número.
- Ícone do site.

### Alterado
- Orbes de espírito andam até o herói, o ímã base subiu e o primeiro nível ficou mais barato.
- Dano por contato vem em golpes, com 0,4 s de proteção depois de cada um.
- Yokais nascem logo além da borda da tela, em qualquer formato de tela.
- Partidas curtas rendem mais moedas, e três treinos do Dojo ficaram mais baratos.

### Corrigido
- A dica de atalho de teclado não aparece mais na tela de toque.

## [0.1.0] Demo Kodama 木霊 - 2026-12-10

Primeira demo jogável.

### Adicionado
- Partida de até 10 minutos em Asakusa com ataque automático e controle por teclado ou toque.
- Três heróis: Akari (ninja), Daichi (samurai) e Yumi (onmyōji), cada um com especial próprio.
- Cinco armas com 5 níveis: Shuriken, Katana, Ofuda, Kitsunebi e Taiko.
- Seis passivas e escolha de 1 entre 3 melhorias a cada nível.
- Cinco yokais do folclore, incluindo o chefe Gashadokuro aos 5 e aos 9 minutos.
- Dojo com seis treinos permanentes comprados com moedas.
- Ranking local com top 10 e nome do jogador.
- Estatísticas de cada partida salvas no navegador e simulador de balanceamento.
- Documentação de design, personagens, mapas, progressão, dados e balanceamento.

### Alterado
- Curva de XP mais íngreme para as builds não fecharem cedo demais. Detalhes nas [notas de atualização](PATCH_NOTES.md).
- A Katana mira o yokai mais próximo em vez de cortar na direção do movimento.

### Corrigido
- Sair da partida depois de morrer não grava mais o resultado duas vezes no ranking.
- As teclas 1, 2 e 3 na tela de nível só aceitam essas teclas.

[Não lançado]: https://github.com/Kaiomeireles/kizuna-rush/compare/v0.3.0...main
[0.3.0]: https://github.com/Kaiomeireles/kizuna-rush/compare/v0.2.5...v0.3.0
[0.2.5]: https://github.com/Kaiomeireles/kizuna-rush/compare/v0.2.4...v0.2.5
[0.2.4]: https://github.com/Kaiomeireles/kizuna-rush/compare/v0.2.3...v0.2.4
[0.2.3]: https://github.com/Kaiomeireles/kizuna-rush/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/Kaiomeireles/kizuna-rush/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/Kaiomeireles/kizuna-rush/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/Kaiomeireles/kizuna-rush/releases/tag/v0.2.0
[0.1.3]: https://github.com/Kaiomeireles/kizuna-rush/releases/tag/v0.1.3
[0.1.2]: https://github.com/Kaiomeireles/kizuna-rush/releases/tag/v0.1.2
[0.1.1]: https://github.com/Kaiomeireles/kizuna-rush/releases/tag/v0.1.1
[0.1.0]: https://github.com/Kaiomeireles/kizuna-rush/releases/tag/v0.1.0
