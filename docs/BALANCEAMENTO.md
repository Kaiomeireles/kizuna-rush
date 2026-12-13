# Balanceamento

Como o Kizuna Rush decide o que recebe buff ou nerf. As mudanças de cada versão ficam no [PATCH_NOTES.md](../PATCH_NOTES.md).

## Objetivo

Nenhuma build deve ser a única que vale a pena. Se uma arma, passiva ou herói vence muito mais que os outros, todo mundo passa a jogar igual e as escolhas de nível deixam de importar. O balanceamento existe para manter várias builds boas ao mesmo tempo.

## De onde vêm os dados

### 1. Partidas reais (no aparelho)

Ao fim de cada partida, `js/stats.js` guarda no `localStorage` (chave `kizuna-rush:stats:v1`, últimas 200 partidas):

```json
{
  "heroId": "akari",
  "weapons": [{ "id": "shuriken", "level": 5 }, { "id": "taiko", "level": 3 }],
  "passives": { "vento": 2, "forca": 1 },
  "time": 487,
  "kills": 3120,
  "level": 24,
  "victory": false,
  "version": "0.1.0",
  "date": "2026-12-10T22:15:00.000Z"
}
```

Para ver o resumo, abra o jogo, aperte F12 e digite `kizunaStats()` no console. Quando o ranking online existir, o mesmo registro vai junto, sem nome nem dado pessoal, para juntar as partidas de todos os jogadores.

### 2. Simulações

`node tools/simular.mjs 20` roda 20 partidas por herói com um bot que foge dos yokais, busca orbes e escolhe cartas ao acaso. Roda em segundos e serve para testar uma mudança antes de publicar.

`npm run balanco` (`tools/balanco.mjs [partidas] [mapa]`) é a versão mais útil: o bot escolhe cartas de forma razoável (evolução, depois melhorar arma, depois o resto) e o relatório mostra vitórias por herói, de onde vem o dano que o herói leva e o rendimento de cada arma. Com 40 a 60 partidas por herói a margem de erro é de uns 5 a 7 pontos, então compare tendências e rode de novo antes de mexer em algo.

## Sinais de alerta

| Sinal | Limite | O que fazer |
| --- | --- | --- |
| Herói com taxa de vitória muito acima dos outros | mais de 15 pontos acima da média | 🔻 nerf leve nos atributos base |
| Herói muito abaixo | mais de 15 pontos abaixo | 🔺 buff leve |
| Arma presente em quase toda build vencedora | em mais de 80% das vitórias | 🔻 nerf ou 🔄 ajuste |
| Arma quase nunca escolhida | em menos de 10% das partidas | 🔺 buff ou 🔄 novo efeito |
| Partida vencida antes do minuto 8 sem dano | qualquer caso | revisar a dificuldade |

## Dojo e Ameaça

O Dojo cheio quase não perde na simulação, então a dificuldade extra fica na **Ameaça**. Para medir:

```bash
node tools/balanco.mjs 60 asakusa tudo 3      # Dojo completo, Ameaça 3
node tools/balanco.mjs 60 asakusa solo:vida   # só um treino, no nível máximo
```

Os números de referência da v0.2.4 estão em [DOJO.md](DOJO.md). Ao criar ou mexer num treino, meça-o sozinho (`solo:`) e compare com a base.

## Regras para mudar números

1. Uma mudança por vez em cada coisa, para saber o que causou o efeito.
2. Mudanças pequenas: de 5% a 15% por versão.
3. Toda mudança entra no PATCH_NOTES.md com o valor `antes → depois` e uma nota de design explicando o porquê.
4. Depois de mudar, rodar `tools/simular.mjs` e conferir se o problema melhorou sem criar outro.
