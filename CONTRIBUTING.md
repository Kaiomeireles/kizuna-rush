# Como contribuir

Regras de trabalho deste repositório. Valem para qualquer pessoa ou automação que fizer commits aqui.

## Quer ajudar? Abra um pull request

O repositório é público e toda ajuda é bem-vinda, mas só o mantenedor envia commits direto para a `main`. Quem é de fora contribui assim:

1. Faça um **fork** do repositório no GitHub.
2. Crie uma branch no seu fork seguindo os nomes abaixo, por exemplo `fix/katana-sem-alvo`.
3. Faça commits seguindo as [mensagens de commit](#mensagens-de-commit) deste guia.
4. Rode `npm test`, `npm run lint` e `npm run format` (Prettier, com `.prettierrc.json`), teste no navegador (`npx serve .`) e, se mexeu em balanceamento, rode `npm run simular`.
5. Abra um **pull request** para a `main` deste repositório e preencha o modelo que aparece.
6. O mantenedor revisa, pede ajustes se precisar e faz o merge. Nada entra na `main` sem essa revisão.

Para ideias grandes, abra uma issue antes, assim ninguém trabalha à toa. Personagens, nomes e arte precisam seguir a [regra de originalidade](#originalidade).

## Fluxo de branches

1. A `main` sempre roda e é a versão publicada no GitHub Pages.
2. Cada funcionalidade nasce numa branch a partir da `main`:
   - `feature/<nome>` para funcionalidade nova
   - `fix/<nome>` para correção
   - `docs/<nome>` para documentação
   - `refactor/<nome>` para reorganização sem mudar comportamento
   - `chore/<nome>` para configuração e manutenção
3. A branch vai para o GitHub (`git push origin <branch>`) antes do merge.
4. Ao terminar, merge na `main` com `git merge --no-ff`, para o histórico mostrar o que veio junto.
5. O mantenedor faz merge direto, sem pull request. Contribuições de fora chegam por pull request, como explicado acima. A branch **fica no GitHub** depois do merge, como registro do trabalho.

## Versões

| Fase | Tipo de versão | Exemplo | Quando sai |
| --- | --- | --- | --- |
| Demo | Demo nova com nome de yokai | v0.2.0 "Kappa", v0.3.0 "Tengu" | Quando junta conteúdo novo suficiente |
| Demo | Ajuste de balanceamento ou correção | v0.1.1, v0.1.2, v0.1.3 | A qualquer momento, sempre que o teste mostrar algo a ajustar |
| Lançamento | Versão completa | v1.0.0 | Quando a demo estiver redonda |
| Depois da 1.0 | Ajuste de balanceamento ou correção | v1.0.1, v1.0.2, v1.0.3 | Toda semana, no **sábado** |
| Depois da 1.0 | Atualização com conteúdo novo | v1.1.0, v1.2.0, v1.3.0 | Quando a funcionalidade fica pronta |

- Nas demos o balanceamento muda o tempo todo, de propósito: é a fase de deixar a 1.0 perfeita.
- Depois da 1.0, os ajustes se juntam durante a semana e saem num patch só, no sábado.
- Toda versão tem release no GitHub e entrada no [PATCH_NOTES.md](PATCH_NOTES.md), com buffs, nerfs e o motivo de cada mudança ([como decidimos](docs/BALANCEAMENTO.md)).
- Mudança que quem joga vai notar ganha também uma linha curta em `js/novidades.js` (a página Novidades do menu), com a data do dia como `id`.

## Ritmo

- **De 3 a 8 commits por dia**, contando o merge.
- Cada commit precisa fazer sentido sozinho: uma mudança completa, não "wip" nem "ajustes".
- Nada de commits vazios, de só mudar espaço ou de dividir uma mudança em pedaços artificiais.

## Mensagens de commit

Formato [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em português:

```
<tipo>: <resumo no imperativo, até 72 caracteres>

<por que a mudança foi feita e o que muda para quem joga>
```

Tipos: `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `style`, `chore`.

Exemplos:

```
feat: adiciona yokai Kitsune que reaparece perto do herói
fix: impede que o ofuda exploda fora da tela
docs: descreve as evoluções de arma no PROGRESSAO.md
```

## Código

- JavaScript puro em módulos ES, sem framework.
- Números de balanceamento ficam em `js/config.js`, nunca espalhados na lógica.
- Quer criar uma arma? O passo a passo está em [docs/CRIAR_ARMA.md](docs/CRIAR_ARMA.md).
- Nomes de variáveis em inglês; textos do jogo, comentários e documentação em português.
- Antes do merge: `npm test`, `npm run lint` e `npm run format:check` passando, o jogo aberto no navegador, pelo menos uma partida curta e o console sem erros.

## Originalidade

Nenhum personagem, nome, golpe, música ou visual de anime ou jogo existente. Use folclore japonês, lugares reais do Japão e nomes japoneses comuns. Detalhes em [docs/PERSONAGENS.md](docs/PERSONAGENS.md).
