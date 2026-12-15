# Ranking online

O ranking do mundo guarda as partidas de todo mundo num banco gratuito do [Supabase](https://supabase.com) (Postgres). O jogo continua sem servidor próprio: a página estática do GitHub Pages fala direto com a API do Supabase.

Sem configuração, nada disso aparece e o jogo usa só o ranking do aparelho.

**Estado atual (15/12/2026):** ligado. O projeto Supabase se chama `kizunarush` (região `ca-central-1`), o `schema.sql` já foi rodado e a URL e a chave publishable estão em `js/online-config.js`. Foi testado: leitura pública, envio pela função `submit_score`, recusa de escrita direta e de leitura do identificador do aparelho. As linhas de teste foram apagadas.

## Por que Supabase

| Opção | Por que sim ou não |
| --- | --- |
| **Supabase** | Postgres de verdade, regras de segurança no próprio banco e API REST pronta. Tem plano gratuito. **Escolhido.** |
| Firebase (Firestore) | Funciona e tem plano gratuito, mas validar uma tabela de ranking com regras é mais limitado. |
| Cloudflare D1 + Worker | Ótimo e gratuito para começar, mas exige escrever e publicar uma API própria. |

Limites e regras dos planos gratuitos mudam: confira a página de preços do Supabase antes de lançar para muita gente. Projetos gratuitos sem uso podem ser pausados; se acontecer, reative no painel.

## Ligar em 5 passos

1. Crie uma conta em supabase.com e um projeto novo (escolha a região mais perto dos jogadores, por exemplo São Paulo).
2. No painel, abra **SQL Editor**, cole o conteúdo de [`supabase/schema.sql`](../supabase/schema.sql) e clique em **Run**. Isso cria a tabela, as regras de segurança e as funções de envio.
3. Em **Project Settings → API Keys**, copie a **Project URL** e a chave **publishable** (ou a chave `anon`, nos projetos mais antigos).
4. Cole os dois valores em [`js/online-config.js`](../js/online-config.js).
5. Abra o jogo, jogue uma partida e confira a linha "Ranking mundial" no fim. No painel, **Table Editor → scores** mostra a partida.

> A chave publishable pode ficar no repositório: ela só lê o ranking e chama as duas funções de envio. **Nunca** coloque a chave `secret` ou `service_role` no jogo.

## Como funciona

```
Jogo (navegador)  ──fetch──▶  Supabase REST (PostgREST)  ──▶  Postgres
  online.js                    /rest/v1/scores               tabela scores
                               /rest/v1/rpc/submit_score     função (valida e grava)
                               /rest/v1/rpc/rename_score     função (troca o nome)
```

- **Ler:** `GET scores?order=score.desc&limit=20`, com filtro `week=eq.2026-W50` na aba da semana. A chave só enxerga as colunas do ranking; o identificador do aparelho fica escondido.
- **Gravar:** só pela função `submit_score`. A tabela não aceita `INSERT` direto.
- **Rede caiu:** o jogo mostra o ranking do aparelho com um aviso e a partida segue salva localmente.

## Proteção contra pontuação falsa

O banco recusa uma partida quando:

- a pontuação não bate com a fórmula (`tempo × 10 + abates + nível × 50 + 2000 se vitória`);
- há vitória com menos de 590 s;
- os abates passam de `25 por segundo + 100`, ou o nível passa de `5 + segundos / 3`;
- o mesmo aparelho enviou outra partida há menos de 20 s.

Isso impede os absurdos óbvios. Não impede alguém esperto de montar uma partida plausível, porque o jogo roda no navegador do jogador. Para uma demo basta; para um ranking com prêmio seria preciso validar a partida no servidor.

## Privacidade

O jogo guarda no ranking o apelido digitado, o herói e os números da partida. O aparelho ganha um identificador aleatório (`kizuna-rush:device:v1` no `localStorage`) usado só para limitar envios e permitir trocar o apelido por 15 minutos. Nenhum e-mail ou dado pessoal é pedido.

## Testar sem o Supabase

Troque `fetch` por uma função falsa no construtor do `OnlineLeaderboard`: a classe aceita isso como segundo argumento. O formato das respostas está descrito acima.
