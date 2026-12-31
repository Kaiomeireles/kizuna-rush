# Retrospectiva de 2026 · o primeiro mês do Kizuna Rush

O repositório nasceu em 10 de dezembro de 2026. Este é o balanço de 10 a 31 de dezembro: o que entrou, como o trabalho foi feito e o que vem em janeiro.

## Em números

| | 31/12/2026 |
|---|---|
| Dias com commit | 19 de 22 (ficaram sem: 16, 18 e 19/12) |
| Commits (sem contar os merges), contando esta retrospectiva | 188 |
| Merges de branch na `main` | 148 |
| Versões publicadas | 10, da `v0.1.0` (Kodama) à `v0.3.0` (Tengu) |
| Testes automáticos | 212, em 40 arquivos, rodando no GitHub Actions a cada push |
| Código do jogo | 30 módulos em `js/`, cerca de 8.300 linhas, sem build e sem dependências |

## O que entrou

- **Jogo base:** 3 heróis (Akari, Daichi e Yumi), 6 armas, cada uma com a sua evolução, especial Kizuna, passivas e cartas de nível.
- **Mapas:** Neo-Tóquio · Asakusa e o Caminho dos Mil Torii em Kyoto, com regra própria (corredores dos torii), mais o Pátio da Academia para testes.
- **Yokais:** 9 tipos, com comportamentos diferentes: a Kitsune some e reaparece, o Tengu avisa e mergulha, a Rokurokubi estica o pescoço. Chefes: Gashadokuro e Jorōgumo.
- **Progresso:** Dojo com 96 níveis em 5 caminhos e faixas de cor, Ameaça de 0 a 5, 33 trajes, emotes, 20 conquistas, missões diárias e o desafio da semana.
- **Online:** ranking do mundo por mapa e por Ameaça (Supabase).
- **Celular:** PWA que instala e joga sem internet, joystick fixo, modo retrato, vibração e qualidade automática.
- **Acessibilidade:** paleta para daltonismo (Okabe-Ito), rótulos para leitor de tela e abas navegáveis pelo teclado.
- **Dentro do jogo:** enciclopédia com a história de cada herói, yokai e mapa, e a página Novidades.

## Como o trabalho foi feito

- **Uma branch por mudança**, com merge `--no-ff` na `main`, para o histórico mostrar cada funcionalidade separada.
- **Teste junto com o código:** quase todo commit de funcionalidade traz o seu arquivo em `tests/`.
- **Simulação antes de balancear:** `tools/balanco.mjs` joga centenas de partidas com um bot. Foi ela que mostrou, por exemplo, que a primeira versão da Rokurokubi derrubava as vitórias em Kyoto de 49% para 29%.
- **Notas para quem joga:** cada mudança visível entra no CHANGELOG, nas notas de atualização e na página Novidades do jogo.

## Janeiro

Pelo [ROADMAP](../ROADMAP.md), os próximos passos são:

1. Mapa 3, Dōtonbori (Osaka): canal, pontes, água que deixa o herói lento e o chefe Ōmukade.
2. Novos heróis, começando pela Nao Fujiwara e seus drones.
3. Arte que falta: renderizar a Jorōgumo e a Rokurokubi no Blender.
4. Vídeo curto de gameplay no README e a caminhada até a v1.0.
