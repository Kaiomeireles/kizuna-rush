// Testes das armas novas. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { HEROES, WEAPONS } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const STEP = 1 / 60;
const newGame = () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.spawnTimer = 999;
  game.weapons = []; // só as armas do teste
  return game;
};
const run = (game, seconds) => {
  for (let t = 0; t < seconds; t += STEP) game.update(STEP, { direction: { x: 0, y: 0 } });
};

test('Kusarigama melhora a cada nível e chega a 3 foices', () => {
  const { levels } = WEAPONS.kusarigama;
  assert.equal(levels.length, 5);
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i].damage > levels[i - 1].damage);
    assert.ok(levels[i].range >= levels[i - 1].range);
    assert.ok(levels[i].cooldown <= levels[i - 1].cooldown);
  }
  assert.equal(levels[4].count, 3);
});

test('a foice vai até o alcance, volta ao herói e some', () => {
  const game = newGame();
  game.weapons.push({ id: 'kusarigama', level: 1, timer: 0 });
  game.spawnEnemy('kappa', { x: 80, y: 0 }); // no caminho
  game.enemies[0].speed = 0;
  let maxDistance = 0;
  let sawBack = false;
  for (let t = 0; t < 3; t += STEP) {
    game.update(STEP, { direction: { x: 0, y: 0 } });
    for (const p of game.projectiles) {
      if (p.kind !== 'kusari') continue;
      maxDistance = Math.max(maxDistance, Math.hypot(p.x, p.y));
      if (p.phase === 'back') sawBack = true;
    }
  }
  assert.ok(maxDistance >= WEAPONS.kusarigama.levels[0].range * 0.95, `foi até ${Math.round(maxDistance)}`);
  assert.ok(sawBack, 'voltou');
  assert.equal(game.projectiles.filter((p) => p.kind === 'kusari').length, 0, 'sumiu ao voltar');
});

test('a foice corta o mesmo yokai na ida e na volta', () => {
  const game = newGame();
  game.weapons.push({ id: 'kusarigama', level: 1, timer: 0 });
  game.spawnEnemy('kappa', { x: 80, y: 0 });
  const kappa = game.enemies[0];
  kappa.speed = 0;
  kappa.hp = kappa.maxHp = 100000;
  let hits = 0;
  const original = game.damageEnemy.bind(game);
  game.damageEnemy = (enemy, amount, options) => {
    if (enemy === kappa) hits++;
    return original(enemy, amount, options);
  };
  run(game, 1.5);
  assert.equal(hits, 2);
});

test('sem yokais por perto a Kusarigama não dispara', () => {
  const game = newGame();
  game.weapons.push({ id: 'kusarigama', level: 1, timer: 0 });
  run(game, 0.5);
  assert.equal(game.projectiles.length, 0);
});

test('uma arma sem comportamento conhecido é ignorada em vez de derrubar o jogo', async () => {
  const { Game } = await import('../js/game.js');
  const { HEROES } = await import('../js/config.js');
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.view = { width: 800, height: 450 };
  game.spawnTimer = 999;
  // Simula um comportamento ausente: uma arma nos dados sem função em BEHAVIORS.
  const { WEAPONS } = await import('../js/config.js');
  WEAPONS.misteriosa = { name: 'x', description: 'x', levels: [{ damage: 1, cooldown: 1 }] };
  game.weapons.push({ id: 'misteriosa', level: 1, timer: 0 });
  assert.doesNotThrow(() => {
    for (let i = 0; i < 120; i++) game.update(1 / 60, { direction: { x: 0, y: 0 } });
  });
  delete WEAPONS.misteriosa;
});
