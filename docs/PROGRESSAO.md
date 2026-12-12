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

### Passivas

| Passiva | Efeito por nível |
| --- | --- |
| Força | +10% de dano |
| Foco | -8% de recarga |
| Vigor | +20 de vida máxima e cura 20 |
| Passo do Vento | +8% de velocidade |
| Ímã Espiritual | +30% de alcance para coletar |
| Amplitude | +10% de área |

### Especial Kizuna

- A barra enche 1 ponto por abate; 60 pontos liberam o golpe.
- Dano = dano base do especial × bônus de dano × (1 + minuto atual / 10).
- Atinge todos os yokais visíveis.

## 2. Entre partidas: Dojo

Moedas ganhas numa partida:

```
moedas = (moedas coletadas + 1 a cada 6 s sobrevividos + 100 se vencer) × bônus de Sorte
```

| Treino | Efeito por nível | Nível máx. | Custo do nível 1 |
| --- | --- | --- | --- |
| Resistência | +10 de vida | 5 | 25 |
| Força | +5% de dano | 5 | 60 |
| Corrida | +4% de velocidade | 5 | 35 |
| Meditação | +15% de alcance de coleta | 5 | 25 |
| Gato da Sorte | +10% de moedas | 5 | 70 |
| Chá Verde | +0,3 de vida por segundo | 5 | 80 |

Custo de cada nível: `custoBase × (1 + 0,8 × nívelAtual)`.

## 3. Ranking

- Hoje: 10 melhores partidas salvas no aparelho.
- Planejado: placar online **semanal**, que zera toda segunda-feira. Cada partida já guarda o identificador da semana (ex.: `2026-W50`) para facilitar a migração.

## 4. Metas de equilíbrio

| Métrica | Meta |
| --- | --- |
| Primeira subida de nível | antes de 20 s |
| Subidas de nível por partida completa | 25 a 35 |
| Partidas até o primeiro treino do Dojo | 1 |
| Chance de vencer na primeira partida | baixa (menos de 10%) |
