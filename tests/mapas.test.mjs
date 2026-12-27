// Testes dos mapas: dados coerentes, liberação por vitória e ondas de cada mapa. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { ENEMIES, HEROES, MAPS, isMapUnlocked, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { loadSave } = await import('../js/storage.js');

test('ids de mapa são únicos e o primeiro já nasce liberado', () => {
  assert.equal(new Set(MAPS.map((m) => m.id)).size, MAPS.length);
  assert.equal(MAPS[0].unlock, null);
});

test('todo yokai citado em ondas, chefes e eventos existe', () => {
  for (const map of MAPS) {
    for (const wave of map.waves) for (const id of wave.pool) assert.ok(ENEMIES[id], `${map.id}: ${id}`);
    for (const boss of map.bosses) assert.ok(ENEMIES[boss.type]?.boss, `${map.id}: chefe ${boss.type}`);
    for (const event of map.events) assert.ok(ENEMIES[event.enemy], `${map.id}: evento ${event.enemy}`);
  }
});

test('ondas começam em 0 e ficam em ordem crescente; chefes e eventos também', () => {
  for (const map of MAPS) {
    assert.equal(map.waves[0].from, 0, map.id);
    for (const list of [map.waves.map((w) => w.from), map.bosses.map((b) => b.at), map.events.map((e) => e.at)]) {
      assert.deepEqual(
        list,
        [...list].sort((a, b) => a - b),
        map.id,
      );
    }
  }
});

test('Kyoto só libera depois de vencer em Asakusa', () => {
  const kyoto = mapById('kyoto');
  assert.equal(isMapUnlocked(kyoto, {}), false);
  assert.equal(isMapUnlocked(kyoto, { asakusa: true }), true);
  assert.equal(isMapUnlocked(mapById('asakusa'), {}), true);
});

test('mapa desconhecido cai no primeiro', () => {
  assert.equal(mapById('lugar-nenhum'), MAPS[0]);
});

test('o save novo traz mapa escolhido, vitórias e recordes por mapa', () => {
  const save = loadSave();
  assert.equal(save.selectedMap, 'asakusa');
  assert.deepEqual(save.wins, {});
  assert.deepEqual(save.bestTimeByMap, {});
});

test('a partida em Kyoto sorteia só yokais das ondas de Kyoto e informa o mapa no fim', () => {
  const kyoto = mapById('kyoto');
  let result = null;
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver: (r) => (result = r) }, kyoto);
  const allowed = new Set([...kyoto.waves.slice(0, 2).flatMap((w) => w.pool)]);
  // Anota todo yokai que nasce: os que já estão na tela podem ter sido derrotados pela arma.
  const spawned = [];
  const spawnEnemy = game.spawnEnemy.bind(game);
  game.spawnEnemy = (type, options) => {
    spawned.push(type);
    return spawnEnemy(type, options);
  };
  for (let t = 0; t < 20; t += 1 / 60) game.update(1 / 60, { direction: { x: 0, y: 0 } });
  assert.ok(spawned.length > 0);
  for (const type of spawned) assert.ok(allowed.has(type), type);
  game.finish(false);
  assert.equal(result.mapId, 'kyoto');
});
