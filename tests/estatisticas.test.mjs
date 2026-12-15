// Estatísticas totais do jogador: abates, tempo jogado, vitórias e chefes, somados a cada partida.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { HEROES, MAPS } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { addRunToTotals, loadSave } = await import('../js/storage.js');
const { totalsFromRuns } = await import('../js/stats.js');
const { formatPlayTime } = await import('../js/utils.js');

test('cada partida soma abates, segundos, vitórias e chefes', () => {
  const save = loadSave();
  assert.equal(save.totals, null, 'save novo ainda não tem totais');
  addRunToTotals(save, { kills: 120, time: 95.7, victory: false, bosses: 1 });
  addRunToTotals(save, { kills: 300, time: 600, victory: true, bosses: 3 });
  assert.deepEqual(save.totals, { kills: 420, seconds: 695, wins: 1, bosses: 4 });
});

test('quem já jogava ganha os totais do histórico de partidas', () => {
  const runs = [
    { kills: 50, time: 120, victory: false },
    { kills: 200, time: 600, victory: true },
  ];
  assert.deepEqual(totalsFromRuns(runs), { kills: 250, seconds: 720, wins: 1, bosses: 0 });
  assert.deepEqual(totalsFromRuns([]), { kills: 0, seconds: 0, wins: 0, bosses: 0 });
});

test('o fim de partida conta os chefes derrotados', () => {
  let result = null;
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver: (r) => (result = r) }, MAPS[0]);
  game.spawnTimer = 999;
  const boss = MAPS[0].bosses[0];
  game.spawnEnemy(boss.type, { x: 200, y: 0 });
  game.killEnemy(game.enemies.at(-1));
  game.spawnEnemy('hitodama', { x: -200, y: 0 });
  game.killEnemy(game.enemies.at(-1));
  game.finish(false);
  assert.equal(result.bosses, 1);
  assert.equal(result.kills, 2);
});

test('tempo jogado aparece em minutos e depois em horas', () => {
  assert.equal(formatPlayTime(0), '0 min');
  assert.equal(formatPlayTime(59 * 60 + 59), '59 min');
  assert.equal(formatPlayTime(3 * 3600 + 5 * 60), '3h 05min');
});
