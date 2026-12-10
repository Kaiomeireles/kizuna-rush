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
