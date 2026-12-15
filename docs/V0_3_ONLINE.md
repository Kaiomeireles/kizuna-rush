# v0.3 · Online

A v0.3 liga o jogo à internet de duas formas: o **ranking semanal** (já escrito, falta ligar o Supabase) e o **modo cooperativo online** "Travessia", para 2 a 4 pessoas. O modo solo continua exatamente como é.

## 1. Ranking semanal online

O que já existe no repositório:

- `supabase/schema.sql`: tabela `scores`, regras de segurança (leitura pública só das colunas do ranking, escrita só pelas funções `submit_score` e `rename_score`) e validação da pontuação.
- `js/online.js` e `js/online-config.js`: o cliente. Sem URL e chave no `online-config.js`, o jogo usa só o ranking do aparelho.
- A semana vem do banco (`IYYY-"W"IW`, em UTC), então zera sozinha toda segunda-feira.

O que falta para a v0.3:

1. ✅ **Feito em 15/12/2026:** projeto `kizunarush` criado, `schema.sql` rodado e URL e chave **publishable** no `online-config.js` ([passo a passo](RANKING_ONLINE.md)).
2. Ranking separado por **mapa** e por **Ameaça** (hoje a pontuação mistura Ameaça 0 e Ameaça 5). Colunas novas `map_id` e `threat`, e a pontuação do Dojo cheio na Ameaça 5 não deve competir com a do jogador novo na Ameaça 0.
3. Apelido salvo e filtro de palavras ofensivas.
4. Aviso "você entrou no top 10 da semana".
5. Validar mais no servidor: a pontuação continua sendo calculada no navegador, então quem quiser fraudar consegue montar uma partida plausível. Para a demo basta; para prêmio seria preciso o servidor refazer a partida.

## 2. Modo Travessia (cooperativo online)

### A ideia
Nos modos cooperativos de horda de alguns MOBAs, um time atravessa o mapa de um ponto A até um ponto B enfrentando ondas, com um objetivo no meio. A **Travessia** traz isso para o Kizuna Rush: em vez de ficar numa arena fechada por 10 minutos, o grupo **escolta a Lanterna do Kizuna** do Portão A (início) até o Portão B (fim), em um mapa comprido que rola para o lado.

### Como a partida funciona
| Parte | Regra |
| --- | --- |
| Jogadores | 2 a 4, cada um com o seu herói (pode repetir) |
| Objetivo | levar a Lanterna até o Portão B em 12 minutos |
| A Lanterna | anda sozinha, devagar, **só enquanto algum herói está perto**. Se todos se afastam, ela para e os yokais fecham o cerco |
| Pressão | os yokais vêm da frente e dos lados e seguem a Lanterna; a dificuldade sobe com a **distância**, não com o relógio |
| Pontos de controle | a cada 25% do caminho há um santuário: cura todos, revive quem caiu e libera uma escolha de cartas em grupo |
| Chefe | o Portão B é guardado por um chefe; o baú dourado dele é do time |
| Cair | o herói caído vira alma; qualquer amigo que encoste nele por 2 segundos o levanta. Se todos caem, a partida acaba |
| XP e moedas | o XP é individual (cada um monta a sua build); as moedas viram bônus do time e vão para o Dojo de cada um |
| Fim | vitória ao cruzar o Portão B; tempo e Ameaça valem pontos num ranking só de Travessia |

**Por que assim?** Cooperar tem que ser uma escolha constante: ficar junto protege a Lanterna, mas amontoa todo mundo na mesma área de perigo; se separar abre espaço para coletar XP, mas deixa a Lanterna sem escolta. É a mesma tensão do solo (andar ou parar) com um motivo para falar com os amigos.

### Como o online funciona (sem servidor nosso)

O jogo é uma página estática, então a conexão usa o **Supabase Realtime** (canais de *broadcast* entre navegadores):

```
Anfitrião (roda o Game inteiro) ◀──entradas──  Convidados
        │                                          ▲
        └────────── fotos do estado (15 a 20/s) ───┘
                  canal  sala:<CÓDIGO>
```

1. O anfitrião cria a sala e recebe um **código de 4 letras**; os amigos digitam o código.
2. **O anfitrião é a fonte da verdade.** Só o navegador dele simula yokais, dano e drops. Os convidados mandam as **teclas** (direção e especial) e recebem **fotos do estado** (posições, vida, projéteis) para desenhar. É o jeito mais simples de não ter dois jogos divergindo.
3. O convidado **prevê o próprio movimento** na hora e corrige com a foto que chega, para o herói não parecer "preso na lama" com 80 a 150 ms de atraso.
4. Quem está longe vê os outros com um pequeno atraso suave (interpolação).
5. Se o anfitrião sair, a sala fecha (migração de anfitrião fica para depois).

### O que isso custa e arrisca
- **Limites do Supabase Realtime** (mensagens por segundo, conexões simultâneas) variam por plano: conferir antes de lançar. A conta de 4 jogadores a 20 fotos/s é pequena, mas o plano gratuito pode ser apertado com muitas salas.
- **Trapaça:** o anfitrião manda em tudo, então o ranking de Travessia só vale para o grupo, nunca para o mundo. Resultado: placar de Travessia separado e marcado como "por confiança".
- **Desempenho:** o anfitrião simula tudo e desenha; com muitos yokais em celular fraco pode pesar. A Travessia começa com um teto de yokais menor.
- **Privacidade:** o canal usa só o código da sala e o apelido; sem e-mail, sem conta.
- Cada peça do modo é grande: mapa rolante, Lanterna, simulação multi-jogador no `Game`, lobby e rede. Por isso entra em etapas (abaixo), e o solo **não pode** quebrar em nenhuma.

### Etapas
1. **Ranking semanal ligado** (Supabase configurado, aba "Esta semana" funcionando).
2. **`Game` com vários jogadores locais** (sem rede): `players[]` em vez de `player`, câmera que enquadra o grupo, 2 jogadores no mesmo teclado para testar. É a parte que mais mexe no código.
3. **Mapa de Travessia** e a Lanterna, jogável solo e em dupla local.
4. **Lobby e rede**: salas por código, entradas e fotos pelo Realtime, previsão e interpolação.
5. **Ranking de Travessia** e polimento.

## 3. Decisões que dependem do Kaio
- **Número de jogadores:** 2 a 4 ou só 2 no começo?
- **Pode repetir o mesmo herói** na mesma sala?
- **O Dojo vale na Travessia** (sim, com o teto de poder do time) ou o modo é "nivelado"?
- **Quando:** a v0.3 vai antes ou depois do lançamento de 1º de janeiro? O ranking semanal cabe antes; a Travessia é do tamanho de uma versão inteira.
