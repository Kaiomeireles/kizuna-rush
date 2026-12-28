// Testes dos golpes que espalham as pétalas: o jogo anota abates e críticos, e eles somem rápido.
// Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { HEROES, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const quiet = { onLevelUp() {}, onGameOver() {} };

test('abater um yokai anota um golpe no lugar dele, e o golpe some em menos de meio segundo', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, mapById('asakusa'));
  game.player.stats.critChance = 0; // um crítico anota um golpe mais fraco antes do abate
  game.spawnEnemy('hitodama', { x: 120, y: 40 });
  const enemy = game.enemies.at(-1);
  game.damageEnemy(enemy, 9999);
  const impact = game.impacts.find((i) => i.x === 120 && i.y === 40);
  assert.ok(impact);
  assert.ok(impact.power >= 1);
  for (let t = 0; t < 0.5; t += 1 / 60) game.updateEffects(1 / 60);
  assert.ok(!game.impacts.includes(impact));
});

test('a lista de golpes tem limite, para muitos abates seguidos não pesarem', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, mapById('asakusa'));
  for (let i = 0; i < 100; i++) game.addImpact(i, i, 1);
  assert.ok(game.impacts.length <= 24);
  assert.equal(game.impacts.at(-1).x, 99);
});
