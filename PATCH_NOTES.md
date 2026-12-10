# Notas de atualização · Kizuna Rush

Cada demo e cada versão traz aqui o que ficou mais forte, o que ficou mais fraco e por quê. O objetivo do balanceamento é que nenhuma build vire a única opção: se todo mundo joga igual, alguma coisa precisa mudar.

**Legenda**

| Marca | Significado |
| --- | --- |
| 🔺 **BUFF** | ficou mais forte |
| 🔻 **NERF** | ficou mais fraco |
| 🔄 **AJUSTE** | mudou o jeito de funcionar, sem ficar mais forte nem mais fraco |
| 🐛 **CORREÇÃO** | bug corrigido |
| ✨ **NOVO** | conteúdo novo |

Valores aparecem como `antes → depois`.

---

## Demo v0.1.1 · "Kodama" 木霊

*Primeiro ajuste da demo, feito depois de jogar a versão publicada no navegador. O começo da partida estava parado demais e a morte vinha sem aviso.*

### 🔺 BUFF · Orbes de espírito

- Ímã base: `70 → 90`
- **Novo:** orbes fora do ímã andam até o herói e aceleram com o tempo, então sempre chegam.
- XP para sair do nível 1: `7 → 5`

> **Nota de design:** a shuriken mata yokais a até 600 px, e os orbes ficavam no lugar. No teste, aos 0:45 a Akari tinha 24 abates e ainda estava no nível 1, e o primeiro nível só veio em 1:18. Agora ele chega em 10 a 25 s, dependendo do herói e de como você se move. O ímã continua valendo, porque puxa na hora o que está perto.

### 🔄 AJUSTE · Dano por contato

- **Antes:** cada yokai encostado tirava vida sem parar, e o dano de todos somava.
- **Depois:** o contato causa um golpe e o herói fica `0,4 s` protegido, piscando.
- Golpe = `30%` do dano por segundo do yokai mais forte, `+25%` por yokai extra encostado, até `3x`.

> **Nota de design:** cercado, o herói perdia 55 de vida em cerca de 1 segundo. Nos testes simulados a dificuldade geral ficou parecida, mas a morte deixou de ser instantânea: parado no meio da horda, o Daichi passou de 55 s para 90 s de vida. Agora a tela pisca em vermelho e o dano aparece em número, então dá tempo de reagir.

### 🔄 AJUSTE · Onde os yokais nascem

- **Antes:** num círculo do tamanho da diagonal da tela.
- **Depois:** logo além da borda visível, em qualquer formato de tela.

> **Nota de design:** em monitor largo os yokais nasciam a uns 900 px e os primeiros 30 segundos ficavam vazios. Isso também deixou o meio da partida um pouco mais apertado, veja abaixo.

### 🔺 BUFF · Dojo

| Treino | Custo do nível 1 |
| --- | --- |
| Resistência | `40 → 25` |
| Meditação | `40 → 25` |
| Corrida | `50 → 35` |

- Moedas por tempo: `3 por minuto completo → 1 a cada 6 segundos`

> **Nota de design:** uma partida de 1:20 rendia 4 moedas, então a primeira compra levava umas 10 partidas. Agora sai em 2. Treino comprado é o que dá vontade de jogar mais uma.

### 🐛 Correções

- O site ganhou ícone. Antes o navegador mostrava um erro por não achar o ícone.
- A dica "Tecla 1/2/3" não aparece mais na tela de toque.

### 📊 De olho na v0.1.2

60 partidas simuladas depois dos ajustes (20 por herói, cartas ao acaso):

| Herói | Vitórias | Tempo médio |
| --- | --- | --- |
| Daichi | 55% | 8:42 |
| Akari | 25% | 7:12 |
| Yumi | 20% | 6:36 |

- **Daichi** segue bem acima dos outros. Candidato a 🔻 na vida inicial.
- **Yumi** caiu de 35% para 20%. Com os yokais nascendo mais perto, os ofuda lentos sofrem. Candidata a 🔺.
- **Ofuda** ficou com a menor taxa entre as armas (25%), o que bate com a Yumi.
- **Ímã Espiritual** subiu de último para o meio da lista (36%), por causa dos orbes que andam.

---

## Demo v0.1.0 · "Kodama" 木霊

*Kodama é o espírito que mora nas árvores antigas. Primeira demo jogável.*

### ✨ Novo

- 3 heróis: **Akari Tsujimoto** (ninja), **Daichi Morikawa** (samurai) e **Yumi Shirakawa** (onmyōji)
- 5 yokais: Hitodama, Kappa, Karakasa, Oni e o chefe **Gashadokuro**
- 5 armas, 6 passivas, especial Kizuna, Dojo e ranking local

### Balanceamento feito durante os testes

Antes de lançar, rodamos partidas simuladas com bots que fogem dos yokais e buscam os orbes de espírito. Duas coisas não estavam boas.

#### 🔻 NERF · Subida de nível (curva de XP)

| Nível | XP para o próximo |
| --- | --- |
| 1 | `10 → 7` |
| 5 | `38 → 52` |
| 10 | `84 → 191` |
| 20 | `205 → 791` |

Fórmula: `5 + 4n + n^1,6 → 3 + 3n + n^2,2`

> **Nota de design:** com a curva antiga, um bot chegava ao nível 64 e terminava com todas as armas no máximo, vencendo sempre. Isso tira o sentido de escolher: no fim, todo mundo tinha a mesma build. Agora as partidas completas ficam entre os níveis 20 e 35, então não dá para ter tudo e cada carta escolhida pesa. O primeiro nível ficou mais rápido (cerca de 20 s) para o começo não ser parado.

#### 🔄 AJUSTE · Katana (Daichi)

- **Antes:** cortava na direção em que o herói andava.
- **Depois:** corta na direção do yokai mais próximo.

> **Nota de design:** quem joga fugindo anda para longe dos yokais, então a katana cortava o vazio. Nos testes, o Daichi terminou uma partida inteira com 2 abates. Agora a katana segue sendo uma arma de perto, mas acerta quem está do lado.

### 🐛 Correções

- Desistir depois de morrer registrava a mesma partida duas vezes no ranking.

### 📊 De olho na próxima demo

Depois dos ajustes, 60 partidas simuladas (20 por herói, escolhendo cartas ao acaso):

| Herói | Vitórias | Tempo médio |
| --- | --- | --- |
| Daichi | 60% | 8:50 |
| Yumi | 35% | 7:39 |
| Akari | 25% | 7:55 |

- **Daichi** ganhou muito mais que os outros. A vida alta somada à katana nova pode estar forte demais. Candidato a 🔻 se os dados reais confirmarem.
- **Akari** ficou abaixo. Candidata a 🔺, talvez mais vida ou um shuriken extra no nível 1.
- **Ímã Espiritual** teve a menor taxa de vitória entre as passivas (39%). Pode precisar de um efeito a mais.
- As cinco armas ficaram equilibradas entre si, de 40% a 44% de vitórias.

---

*Como decidimos o que muda: [docs/BALANCEAMENTO.md](docs/BALANCEAMENTO.md).*
