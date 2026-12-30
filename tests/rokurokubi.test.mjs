// Testes da Rokurokubi: mira parada, estica o pescoço em linha reta e acerta uma vez. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { ENEMIES, HEROES, MAPS } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { LORE_ENEMIES } = await import('../js/lore.js');

const STEP = 1 / 60;
const { neck } = ENEMIES.rokurokubi;
const newGame = () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.spawnTimer = 999; // só os yokais do teste
  game.hazardTimer = 999;
  game.player.invulnerable = 0;
  return game;
};
const run = (game, seconds) => {
  for (let t = 0; t < seconds; t += STEP) game.update(STEP, { direction: { x: 0, y: 0 } });
};
const spawnNear = (game, dx) => {
  game.spawnEnemy('rokurokubi', { x: game.player.x + dx, y: game.player.y });
  const enemy = game.enemies.at(-1);
  enemy.timer = 0.01;
  return enemy;
};

test('Rokurokubi aparece em Kyoto no fim da partida e tem história', () => {
  const kyoto = MAPS.find((m) => m.id === 'kyoto');
  assert.ok(kyoto.waves.some((w) => w.from >= 200 && w.pool.includes('rokurokubi')));
  assert.ok(!kyoto.waves.some((w) => w.from < 200 && w.pool.includes('rokurokubi')), 'não aparece cedo');
  assert.ok(LORE_ENEMIES.rokurokubi);
  assert.ok(neck.length > neck.range, 'o pescoço alcança quem está na distância em que ela mira');
});

test('mira parada e depois acerta o herói uma vez só', () => {
  const game = newGame();
  const enemy = spawnNear(game, 180);
  const hp = game.player.hp;
  run(game, 0.05);
  assert.equal(enemy.mode, 'aim');
  const parada = { x: enemy.x, y: enemy.y };
  run(game, neck.warn * 0.5);
  assert.deepEqual({ x: enemy.x, y: enemy.y }, parada, 'mirando fica parada');
  assert.equal(game.player.hp, hp, 'a mira não machuca');

  run(game, neck.warn * 0.5 + neck.strike + 0.05);
  assert.ok(game.player.hp < hp, 'o pescoço acertou');
  const depois = game.player.hp;
  game.player.invulnerable = 0;
  run(game, neck.retract * 0.5);
  assert.equal(game.player.hp, depois, 'acerta uma vez por bote');
  run(game, neck.retract);
  assert.equal(enemy.mode, 'walk');
  assert.equal(enemy.neckLength, 0);
});

test('quem sai da linha durante a mira não leva o golpe', () => {
  const game = newGame();
  const enemy = spawnNear(game, 180);
  const hp = game.player.hp;
  run(game, 0.05);
  assert.equal(enemy.mode, 'aim');
  game.player.y += 120; // desviou para o lado
  run(game, neck.warn + neck.strike + neck.retract);
  assert.equal(game.player.hp, hp);
});

test('longe demais, ela só anda e não mira', () => {
  const game = newGame();
  const enemy = spawnNear(game, neck.range + 200);
  run(game, 0.3);
  assert.equal(enemy.mode, 'walk');
});
