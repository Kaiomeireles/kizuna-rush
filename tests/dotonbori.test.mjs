// Testes do mapa 3, Dōtonbori (Osaka), ainda em obras: fica fora do menu normal, a água do canal tem
// pontes livres e o herói nasce em terra firme. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { ENEMIES, HEROES, MAPS, WIP_MAPS, isMapUnlocked, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { DOTONBORI_ARENA } = await import('../js/data/dotonbori.js');
const { LORE_MAPS } = await import('../js/lore.js');

const quiet = { onLevelUp() {}, onGameOver() {} };
const map = mapById('dotonbori');

test('Dōtonbori está em obras: fora do menu normal, sem valer ranking, e só abre com ?dev', () => {
  assert.equal(map.id, 'dotonbori');
  assert.ok(WIP_MAPS.includes(map));
  assert.ok(!MAPS.includes(map), 'não aparece no menu normal');
  assert.ok(map.wip && map.test, 'prévia: não conta para missões, conquistas e ranking');
  assert.equal(map.unlock.map, 'kyoto');
  assert.equal(isMapUnlocked(map, {}), false, 'sem ?dev a prévia fica trancada');
  assert.equal(isMapUnlocked(map, { kyoto: true }), false, 'nem vencendo Kyoto, enquanto estiver em obras');
  assert.equal(isMapUnlocked(map, {}, true), true, 'com ?dev abre sem vitória');
  assert.ok(LORE_MAPS.dotonbori);
});

test('o canal cruza a arena e cada ponte cobre a água de margem a margem', () => {
  const [canal] = DOTONBORI_ARENA.canal;
  assert.equal(canal.w, DOTONBORI_ARENA.width);
  assert.ok(Math.abs(canal.y) + canal.h / 2 < DOTONBORI_ARENA.height / 2 - DOTONBORI_ARENA.margin);
  assert.equal(DOTONBORI_ARENA.pontes.length, 3);
  for (const bridge of DOTONBORI_ARENA.pontes) {
    assert.equal(bridge.y, canal.y);
    assert.ok(bridge.h > canal.h, 'a ponte passa das duas margens');
    assert.ok(Math.abs(bridge.x) + bridge.w / 2 < DOTONBORI_ARENA.width / 2 - DOTONBORI_ARENA.margin);
  }
});

test('nenhum obstáculo fica na água nem no caminho das pontes', () => {
  const [canal] = DOTONBORI_ARENA.canal;
  for (const o of DOTONBORI_ARENA.obstacles) {
    const inWater = Math.abs(o.y - canal.y) < canal.h / 2 + o.r;
    assert.ok(!inWater, `${o.type} em ${o.x},${o.y} está na água`);
    for (const b of DOTONBORI_ARENA.pontes) {
      const onBridgePath = Math.abs(o.x - b.x) < b.w / 2 + o.r && Math.abs(o.y - b.y) < b.h / 2 + o.r;
      assert.ok(!onBridgePath, `${o.type} em ${o.x},${o.y} fecha a ponte`);
    }
  }
});

test('o herói nasce seco, a água vale no canal e a ponte é terra firme', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, map);
  assert.equal(game.inRuleZone(game.player.x, game.player.y), false);
  const [canal] = DOTONBORI_ARENA.canal;
  assert.equal(game.inRuleZone(-350, canal.y), true);
  assert.equal(game.inRuleZone(0, canal.y), false, 'ponte do meio');
  assert.equal(game.ruleSpeedFor({ type: 'kappa', x: -350, y: canal.y, def: ENEMIES.kappa }), map.rule.swimmers.kappa);
});

test('ondas, chefes e eventos só usam yokais que existem, e o kappa está no mapa', () => {
  const used = [...map.waves.flatMap((w) => w.pool), ...map.bosses.map((b) => b.type), ...map.events.map((e) => e.enemy)];
  for (const id of used) assert.ok(ENEMIES[id], id);
  assert.ok(map.waves[1].pool.includes('kappa'), 'o kappa chega cedo');
  for (const boss of map.bosses) assert.ok(ENEMIES[boss.type].boss, boss.type);
});
