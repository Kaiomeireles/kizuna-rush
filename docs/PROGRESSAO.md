# Progressão

Duas camadas de progressão: uma que zera a cada partida (níveis e armas) e uma que fica para sempre (Dojo).

## 1. Dentro da partida

### Níveis

XP necessário para passar do nível `n` para `n + 1`:

```
xpParaProximo(n) = floor(1 + 3n + n^2,2)
```

| Nível | XP para o próximo |
| --- | --- |
| 1 | 5 |
| 5 | 50 |
| 10 | 189 |
| 20 | 789 |

Ao subir, o jogo pausa e mostra 3 cartas sorteadas entre:

- **Arma nova** (até 4 armas ao mesmo tempo);
- **Nível de arma** (cada arma vai até o nível 5);
- **Passiva** (cada passiva vai até o nível 5).

Orbes fora do alcance do ímã andam devagar até o herói, então nenhum abate se perde.

Quando tudo está no máximo, as cartas viram Onigiri (+30 de vida) e Bolsa de Moedas (+15 moedas).

### Armas

| Arma | Como ataca | Nível 1 | Nível 5 |
| --- | --- | --- | --- |
| Shuriken | Projétil no yokai mais próximo | 10 de dano, 1 projétil | 24 de dano, 4 projéteis, atravessa 3 |
| Katana | Corte em arco no yokai mais próximo | 24 de dano, arco de 126° | 58 de dano, arco de 206° |
| Ofuda | Talismã que explode em área | 16 de dano, 1 talismã | 38 de dano, 4 talismãs |
| Kitsunebi | Chamas de raposa que giram em volta | 2 chamas | 5 chamas |
| Kusarigama | Foice na ponta de uma corrente: sai até o alcance, volta e corta nas duas passadas | 14 de dano, 1 foice, alcance 190 | 32 de dano, 3 foices, alcance 280 |
| Tambor Taiko | Onda de choque que empurra | raio 110 | raio 175 |

### Evoluções

Uma arma no **nível 5** com a **passiva certa** (nível 1 já basta) abre uma **carta dourada** na subida de nível. Ela sempre aparece entre as três opções. Escolher a carta troca a arma por uma versão lendária, no mesmo espaço, e a arma de origem não volta a ser oferecida. A enciclopédia no menu guarda as evoluções já descobertas.

| Arma | Passiva | Evolução | O que muda |
| --- | --- | --- | --- |
| Shuriken | Passo do Vento | Fūma Tempestade | 7 shurikens, 34 de dano, atravessa 6 |
| Katana | Força | Lâmina da Aurora | corte em volta inteira, 95 de dano, raio 150 |
| Ofuda | Amplitude | Grande Selo | 6 talismãs, 58 de dano, explosão de raio 115 |
| Kitsunebi | Foco | Nove Chamas | 9 chamas mais rápidas, 28 de dano |
| Tambor Taiko | Vigor | Trovão de Raijin | raio 260, 70 de dano, empurrão 340, recarga 1,5 s |
| Kusarigama | Armadura de Bambu | Corrente de Ryūjin | 5 foices de jade, 52 de dano, alcance 340, recarga 1,05 s |

### Passivas

| Passiva | Efeito por nível |
| --- | --- |
| Força | +10% de dano |
| Foco | -8% de recarga |
| Vigor | +20 de vida máxima e cura 20 |
| Passo do Vento | +8% de velocidade |
| Ímã Espiritual | +30% de alcance para coletar |
| Amplitude | +10% de área |
| Armadura de Bambu | -6% de dano recebido (soma com a Couraça de Bambu do Dojo) |

### Especial Kizuna

- A barra enche 1 ponto por abate; 60 pontos liberam o golpe.
- Dano = dano base do especial × bônus de dano × (1 + minuto atual / 10).
- Atinge todos os yokais visíveis.

## 2. Entre partidas: Dojo

Moedas ganhas numa partida:

```
moedas = (moedas coletadas + 1 a cada 6 s sobrevividos + 100 se vencer) × bônus de Sorte
```

O Dojo tem **21 treinos em 5 caminhos** (Corpo, Lâmina, Espírito, Fortuna e Maestria), com pré-requisitos entre eles. A lista completa, com efeitos e custos, está em [DOJO.md](DOJO.md). Quando o Dojo acaba, a dificuldade sobe pela **Ameaça** (0 a 5), explicada no mesmo arquivo.

Custo de cada nível: `custoBase × (1 + 0,8 × nívelAtual)`.

## 3. Missões diárias

Três missões por dia, no botão **Missões** do menu. São sorteadas pela data, então todo mundo tem as mesmas, e renovam à meia-noite do aparelho. As moedas entram na hora em que a missão fecha. Partidas no Pátio da Academia não contam.

| Missão | Como conta | Moedas |
| --- | --- | --- |
| Derrote 400 yokais | soma do dia | 30 |
| Derrote 250 yokais numa partida | melhor partida | 35 |
| Sobreviva 5 minutos numa partida | melhor partida | 35 |
| Jogue 15 minutos no total | soma do dia | 30 |
| Jogue 3 partidas | soma do dia | 20 |
| Chegue ao nível 15 numa partida | melhor partida | 30 |
| Derrote um Gashadokuro | soma do dia | 40 |
| Evolua uma arma | soma do dia | 40 |
| Ganhe 120 moedas em partidas | soma do dia | 25 |
| Vença uma partida | soma do dia | 60 |

As regras ficam em `js/missoes.js`.

### Conquistas

Vinte objetivos que ficam para sempre, listados embaixo das missões. Cada um paga moedas uma vez só (2.495 no total). Os da partida são conferidos enquanto se joga, com um aviso no alto da tela; os da vida inteira somam todas as partidas. O Pátio da Academia também não conta aqui.

| Conquista | Objetivo | Onde conta | Moedas |
| --- | --- | --- | --- |
| Primeiros Cem | Derrote 100 yokais numa partida | na partida | 25 |
| Ceifador | Derrote 1.000 yokais numa partida | na partida | 60 |
| Mar de Almas | Derrote 3.000 yokais numa partida | na partida | 150 |
| Meio Caminho | Sobreviva 5 minutos numa partida | na partida | 40 |
| Amanhecer | Vença uma partida | na partida | 100 |
| Aluno Exemplar | Chegue ao nível 20 numa partida | na partida | 60 |
| Quebra-Ossos | Derrote um Gashadokuro | na partida | 50 |
| Quatro Vezes Ossos | Derrote os quatro Gashadokuro numa partida | na partida | 200 |
| Lenda Desperta | Evolua uma arma | na partida | 50 |
| Duas Lendas | Evolua duas armas na mesma partida | na partida | 120 |
| Tesouro Dourado | Abra um baú dourado | na partida | 40 |
| Laço Forte | Use o especial Kizuna 10 vezes numa partida | na partida | 80 |
| Intocável | Chegue aos 3 minutos sem levar dano | na partida | 120 |
| Dez Mil Almas | Derrote 10.000 yokais no total | vida inteira | 100 |
| Maratona | Jogue 1 hora no total | vida inteira | 100 |
| Veterano da Academia | Jogue 50 partidas | vida inteira | 150 |
| Trio do Kizuna | Vença com os três heróis | vida inteira | 250 |
| Mil Torii | Vença no Caminho dos Mil Torii, em Kyoto | vida inteira | 200 |
| Olho da Tormenta | Vença na Ameaça 3 ou acima | vida inteira | 300 |
| Arsenal Lendário | Descubra todas as evoluções de arma | vida inteira | 300 |

As regras ficam em `js/conquistas.js`.

## 4. Ranking

- Hoje: 10 melhores partidas salvas no aparelho.
- Planejado: placar online **semanal**, que zera toda segunda-feira. Cada partida já guarda o identificador da semana (ex.: `2026-W50`) para facilitar a migração.

## 5. Metas de equilíbrio

| Métrica | Meta |
| --- | --- |
| Primeira subida de nível | antes de 20 s |
| Subidas de nível por partida completa | 25 a 35 |
| Partidas até o primeiro treino do Dojo | 1 |
| Chance de vencer na primeira partida | baixa (menos de 10%) |
