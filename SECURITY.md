# Segurança

## Versões que recebem correção

Só a versão mais recente publicada em https://kaiomeireles.github.io/kizuna-rush/ recebe correções de segurança.

## Como avisar sobre uma falha

Encontrou algo que deixa trapacear no ranking, expõe dados ou abre brecha no jogo ou no banco do ranking? **Não abra uma issue pública.** Use o aviso privado do GitHub:

1. Abra a aba **Security** do repositório.
2. Clique em **Report a vulnerability**.
3. Conte o que viu, como repetir e o que acha que pode acontecer.

O aviso chega só ao mantenedor, que responde assim que puder e avisa quando a correção sair.

## O que o jogo guarda

- O progresso fica no `localStorage` do seu navegador e não sai do aparelho.
- O ranking do mundo, quando ligado, guarda o apelido digitado, o herói e os números da partida, mais um identificador aleatório do aparelho usado só para limitar envios. Nenhum e-mail ou dado pessoal é pedido, e o banco valida os envios contra valores impossíveis. Detalhes em [docs/RANKING_ONLINE.md](docs/RANKING_ONLINE.md).
- Nenhuma chave secreta fica no código. A chave pública do ranking é feita para ser pública, e as regras do banco é que protegem os dados.
