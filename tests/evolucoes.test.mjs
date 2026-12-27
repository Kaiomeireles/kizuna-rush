// Testes das evoluções de arma. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { EVOLUTIONS, HEROES, MAX_WEAPONS, PASSIVES, WEAPONS } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { weaponKind, weaponStats } = await import('../js/weapons.js');
const { loadSave } = await import('../js/storage.js');

const newGame = () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.spawnTimer = 999;
  game.weapons = [];
  return game;
};
const give = (game, id, level) => game.weapons.push({ id, level, timer: 0 });

test('cada evolução liga uma arma comum a uma passiva e a uma arma evoluída coerente', () => {
  assert.equal(new Set(EVOLUTIONS.map((e) => e.weapon)).size, EVOLUTIONS.length, 'uma evolução por arma');
  for (const { weapon, passive, into } of EVOLUTIONS) {
    assert.ok(WEAPONS[weapon] && !WEAPONS[weapon].evolved, weapon);
    assert.equal(WEAPONS[weapon].levels.length, 5, `${weapon} vai até o nível 5`);
    assert.ok(PASSIVES[passive], passive);
    assert.ok(WEAPONS[into].evolved, into);
    assert.equal(weaponKind(into), weapon, `${into} se comporta como ${weapon}`);
    assert.equal(WEAPONS[into].levels.length, 1);
  }
});

test('a arma evoluída é mais forte que a de nível 5', () => {
  const player = { damage: 1, cooldown: 1, area: 1 };
  for (const { weapon, into } of EVOLUTIONS) {
    const antes = weaponStats({ id: weapon, level: 5 }, player);
    const depois = weaponStats({ id: into, level: 1 }, player);
    assert.ok(depois.damage > antes.damage, `${into} dano`);
  }
});

test('a carta de evolução só aparece com a arma no nível 5 e a passiva certa', () => {
  const game = newGame();
  give(game, 'shuriken', 4);
  game.passives.vento = 1;
  assert.equal(
    game.rollChoices().some((c) => c.kind === 'evolution'),
    false,
    'nível 4 não evolui',
  );

  game.weapons[0].level = 5;
  delete game.passives.vento;
  assert.equal(
    game.rollChoices().some((c) => c.kind === 'evolution'),
    false,
    'sem a passiva não evolui',
  );

  game.passives.vento = 1;
  const choices = game.rollChoices();
  assert.equal(choices[0].kind, 'evolution', 'a evolução vem primeiro');
  assert.equal(choices[0].id, 'fuma');
  assert.equal(choices.length, 3);
});

test('evoluir troca a arma no mesmo lugar e ela não volta a ser oferecida', () => {
  const game = newGame();
  give(game, 'katana', 5);
  game.passives.forca = 2;
  game.pendingLevelUps = 1;
  const choice = game.rollChoices().find((c) => c.kind === 'evolution');
  game.applyChoice(choice);

  assert.equal(game.weapons.length, 1);
  assert.equal(game.weapons[0].id, 'aurora');
  assert.equal(game.weapons[0].level, 1);
  assert.deepEqual(game.evolutions, ['aurora']);

  for (let i = 0; i < 40; i++) {
    for (const c of game.rollChoices()) {
      assert.notEqual(c.id, 'katana', 'a katana comum não volta');
      assert.notEqual(c.id, 'aurora', 'a evoluída só vem pela evolução');
    }
  }
});

test('armas evoluídas não ocupam um espaço a mais', () => {
  const game = newGame();
  give(game, 'taiko', 5);
  game.passives.vigor = 1;
  game.applyChoice({ kind: 'evolution', id: 'trovao', from: 'taiko', name: 'x' });
  assert.ok(game.weapons.length <= MAX_WEAPONS);
});

test('o Fūma Tempestade dispara sete shurikens', () => {
  const game = newGame();
  give(game, 'fuma', 1);
  game.spawnEnemy('kappa', { x: 200, y: 0 });
  game.enemies[0].speed = 0;
  game.update(1 / 60, { direction: { x: 0, y: 0 } });
  assert.equal(game.projectiles.filter((p) => p.kind === 'shuriken').length, 7);
});

test('o save novo guarda as evoluções descobertas', () => {
  assert.deepEqual(loadSave().evolutions, {});
});
