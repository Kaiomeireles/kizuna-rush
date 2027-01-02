// Tecla B no ?dev: chama um chefe perto do herói para testar ataques e arte. A partida vira teste.
// Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { ENEMIES, HEROES, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

function run(mapId) {
  const over = [];
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver: (r) => over.push(r) }, mapById(mapId));
  game.enemies.length = 0;
  return { game, over };
}

test('chama cada chefe do jogo, um por vez, perto do herói', () => {
  const { game } = run('asakusa');
  const bosses = Object.keys(ENEMIES).filter((id) => ENEMIES[id].boss);
  const called = bosses.map(() => game.summonBossForTest());
  assert.deepEqual(called, bosses);
  for (const enemy of game.enemies) {
    assert.ok(enemy.def.boss);
    assert.ok(Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y) < 400, 'aparece na tela');
  }
  assert.equal(game.summonBossForTest(), bosses[0], 'volta ao primeiro');
});

test('partida com chefe chamado vira teste; partida normal não', () => {
  const normal = run('asakusa');
  normal.game.finish(false);
  assert.equal(normal.over[0].test, false);

  const dev = run('asakusa');
  dev.game.summonBossForTest();
  dev.game.finish(false);
  assert.equal(dev.over[0].test, true);

  const patio = run('patio');
  patio.game.finish(false);
  assert.equal(patio.over[0].test, true, 'mapa de teste continua teste');
});
