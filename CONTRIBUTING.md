# Como contribuir

Regras de trabalho deste repositório. Valem para qualquer pessoa ou automação que fizer commits aqui.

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
5. Sem pull request por enquanto. A branch **fica no GitHub** depois do merge, como registro do trabalho.

## Versões

- Antes da 1.0, cada versão é uma **demo** com nome de yokai: v0.1.0 "Kodama", v0.2.0 "Kappa", v0.3.0 "Tengu" e assim por diante.
- A 1.0 é o lançamento. Depois vêm 1.1, 1.2, 1.3...
- Toda versão tem release no GitHub e entrada no [PATCH_NOTES.md](PATCH_NOTES.md), com buffs, nerfs e o motivo de cada mudança ([como decidimos](docs/BALANCEAMENTO.md)).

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
- Nomes de variáveis em inglês; textos do jogo, comentários e documentação em português.
- Teste no navegador antes do merge: abrir o jogo, jogar pelo menos uma partida curta e checar o console.

## Originalidade

Nenhum personagem, nome, golpe, música ou visual de anime ou jogo existente. Use folclore japonês, lugares reais do Japão e nomes japoneses comuns. Detalhes em [docs/PERSONAGENS.md](docs/PERSONAGENS.md).
