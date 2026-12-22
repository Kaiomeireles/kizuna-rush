// Números de cada herói (a ficha na enciclopédia). Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const { addRunToHeroStats, emptyHeroStats, loadSave, writeSave } = await import('../js/storage.js');

test('save novo começa sem números de herói', () => {
  store.clear();
  assert.deepEqual(loadSave().heroStats, {});
});

test('cada partida soma só no herói que jogou', () => {
  const save = loadSave();
  addRunToHeroStats(save, { heroId: 'akari', kills: 120, time: 95.7, level: 9, victory: false });
  addRunToHeroStats(save, { heroId: 'akari', kills: 300, time: 600, level: 24, victory: true });
  addRunToHeroStats(save, { heroId: 'yumi', kills: 40, time: 61, level: 4, victory: false });
  assert.deepEqual(save.heroStats.akari, { runs: 2, kills: 420, seconds: 695, wins: 1, bestTime: 600, bestLevel: 24 });
  assert.deepEqual(save.heroStats.yumi, { runs: 1, kills: 40, seconds: 61, wins: 0, bestTime: 61, bestLevel: 4 });
  assert.equal(save.heroStats.daichi, undefined);
});

test('melhor tempo e maior nível não caem com uma partida pior', () => {
  const save = loadSave();
  addRunToHeroStats(save, { heroId: 'daichi', kills: 10, time: 300, level: 12 });
  addRunToHeroStats(save, { heroId: 'daichi', kills: 5, time: 20, level: 2 });
  assert.equal(save.heroStats.daichi.bestTime, 300);
  assert.equal(save.heroStats.daichi.bestLevel, 12);
});

test('o save guarda e completa números antigos', () => {
  store.clear();
  const save = loadSave();
  addRunToHeroStats(save, { heroId: 'akari', kills: 7, time: 30, level: 3 });
  writeSave(save);
  assert.deepEqual(loadSave().heroStats.akari, { runs: 1, kills: 7, seconds: 30, wins: 0, bestTime: 30, bestLevel: 3 });
  store.set('kizuna-rush:save:v1', JSON.stringify({ heroStats: { yumi: { runs: 2 } } }));
  assert.deepEqual(loadSave().heroStats.yumi, { ...emptyHeroStats(), runs: 2 });
});
