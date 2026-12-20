# Como criar uma arma nova

Este guia mostra o caminho completo de uma arma, do número no `config.js` até a carta dourada da evolução. O exemplo é a **Kusarigama**, a foice na corrente, e a evolução dela, a **Corrente de Ryūjin**.

Antes de começar, leia o [CONTRIBUTING](../CONTRIBUTING.md): a arma nasce numa branch `feature/<nome>`, com nome e visual 100% originais.

## 1. Os números: `js/config.js`

Cada arma é uma entrada em `WEAPONS`, com nome, descrição curta (aparece na carta) e **5 níveis**. Os campos de cada nível são livres: a arma usa os que precisar.

```js
kusarigama: {
  name: 'Kusarigama',
  description: 'Foice presa a uma corrente: sai, corta tudo no caminho e volta.',
  levels: [
    { damage: 13, cooldown: 1.95, count: 1, range: 190, speed: 520 },
    // ... até o nível 5
  ],
},
```

- `damage` já sai multiplicado pela Força do herói.
- `cooldown` já sai multiplicado pelo Foco.
- `radius` já sai multiplicado pela Amplitude. Use outro nome (como `range`) se não quiser esse bônus, e aplique `player.stats.area` você mesmo onde fizer sentido.

Quem faz essas contas é `weaponStats` em `js/weapons.js`.

## 2. O ataque: `js/weapons.js`

O "como ataca" fica em `BEHAVIORS`, com a mesma chave da arma. A função roda quando a recarga zera e devolve `true` se atacou (aí a recarga recomeça) ou `false` se não tinha alvo (tenta de novo no próximo quadro).

```js
kusarigama(weapon, game, stats) {
  const targets = /* yokais mais próximos */;
  if (targets.length === 0) return false;
  for (let i = 0; i < stats.count; i++) {
    game.projectiles.push({ kind: 'kusari', /* posição, ângulo, dano, raio... */ hits: new Set() });
  }
  game.sound('kusari');
  return true;
},
```

Ferramentas úteis do `game`:

| O quê | Para quê |
| --- | --- |
| `game.nearestEnemy(ponto, alcance)` | o alvo mais perto |
| `game.forEnemiesInRadius(x, y, raio, fn)` | golpe em área |
| `game.damageEnemy(inimigo, dano, { knockback, from })` | causa dano, empurra e conta o abate |
| `game.projectiles.push({...})` | algo que voa pela tela |
| `game.effects.push({ kind: 'ring', ... })` | anel de efeito |
| `game.shake(força)` e `game.sound(nome)` | tremida e som |

## 3. O que voa: `js/game.js`

Se a arma solta um projétil com movimento próprio, dê a ele um `kind` novo e trate esse `kind` em `updateProjectiles`. A Kusarigama usa `updateKusari`: a foice vai em linha reta até o alcance, limpa a lista de acertos e volta cortando de novo.

Use `p.hits` (um `Set`) para não acertar o mesmo yokai duas vezes na mesma passada, e `this.grid.query` para buscar só os yokais perto do projétil.

## 4. O desenho: `js/renderer.js` e os sprites

- **Na tela:** `drawProjectiles` tenta primeiro um sprite (`assets/sprites/projeteis/<nome>.png`, tamanho em `WEAPON_ART.size`). Sem o arquivo, desenha formas simples. A Kusarigama tem `drawKusari`, que liga o herói à foice com a corrente.
- **Na carta:** o ícone fica em `assets/sprites/armas/<id>.png`, 128×128 com fundo transparente. Os ícones saem do Blender com `tools/blender/armas.py`. A arte segue o [guia de arte das armas](ARTE_ARMAS.md).

## 5. O som: `js/audio.js` (opcional)

Todo som é sintetizado na hora. Crie uma entrada no mapa de sons e, se a arma atacar muito rápido, um tempo mínimo em `COOLDOWNS` para a horda não virar ruído. Sem som novo, a arma fica muda, mas funciona.

## 6. A história: `js/lore.js` e `docs/LORE.md`

Toda arma precisa de uma frase em `LORE_WEAPONS`. O teste `tests/lore.test.mjs` falha se faltar. A mesma frase entra na tabela de `docs/LORE.md`.

## 7. A evolução (opcional)

Uma arma no nível 5 com a passiva certa abre a carta dourada. São três passos:

1. Uma linha em `EVOLUTIONS`:

   ```js
   { weapon: 'kusarigama', passive: 'bambu', into: 'ryujin' },
   ```

2. A arma evoluída em `WEAPONS`, com `evolved: true`, um nível só e `kind` apontando para a arma de origem (ela usa o mesmo ataque):

   ```js
   ryujin: {
     name: 'Corrente de Ryūjin',
     evolved: true,
     kind: 'kusarigama',
     color: '#7dffc4',
     levels: [{ damage: 52, cooldown: 1.05, count: 5, range: 340, speed: 700, blade: 22 }],
   },
   ```

3. O ícone em `assets/sprites/armas/ryujin.png` e a frase em `LORE_WEAPONS`.

Os testes de `tests/evolucoes.test.mjs` já conferem toda evolução da lista: a arma de origem tem 5 níveis, a evoluída tem um, ela se comporta como a de origem e bate mais forte que o nível 5.

## 8. Os documentos

- `README.md`: a linha da arma na tabela de armas e evoluções.
- `docs/PROGRESSAO.md`: números do nível 1 e do nível 5, e a evolução.
- `CHANGELOG.md` e `PATCH_NOTES.md`: o que mudou e por quê, na seção da próxima versão.

## 9. Testes e balanceamento

1. Escreva pelo menos um teste em `tests/` que solte a arma e confira o resultado (veja `tests/armas.test.mjs` e `tests/bambu.test.mjs`).
2. Rode `npm test`. O GitHub Actions roda os mesmos testes em cada push e pull request.
3. Rode `node tools/balanco.mjs 30` e compare a taxa de vitória da arma com as outras. O jeito de decidir buffs e nerfs está em [BALANCEAMENTO](BALANCEAMENTO.md).
4. Jogue uma partida de verdade: número bom no papel pode ser chato na mão.
