// Testes das arenas fechadas com obstáculos (Asakusa, Kyoto e Pátio). Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { HEROES, MAPS, PROPS, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const arenaMaps = MAPS.filter((m) => m.arena);
const newGame = (m) => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} }, m);
  game.view = { width: 800, height: 450 };
  game.spawnTimer = 999;
  game.player.stats.maxHp = 1e9;
  game.player.hp = 1e9;
  return game;
};
const walk = (game, direction, seconds) => {
  for (let i = 0; i < seconds * 60; i++) game.update(1 / 60, { direction });
};
const solids = (arena) => arena.obstacles.filter((o) => o.solid !== false);

test('há mapas com arena e cada um tem a imagem do chão e os props no repositório', () => {
  assert.ok(arenaMaps.length >= 1);
  for (const map of arenaMaps) {
    const { arena } = map;
    assert.ok(existsSync(new URL(`../${arena.image}`, import.meta.url)), `${map.id}: imagem do chão`);
    for (const type of new Set(arena.obstacles.filter((o) => o.draw !== false).map((o) => o.type))) {
      if (type === 'lago') continue; // o lago faz parte do chão
      assert.ok(PROPS.size[type], `${map.id}: tamanho do prop ${type}`);
      assert.ok(existsSync(new URL(`../${PROPS.path}/${type}.png`, import.meta.url)), `${map.id}: arquivo do prop ${type}`);
    }
  }
});

test('todo obstáculo cabe na arena e o centro, onde o herói começa, está livre', () => {
  for (const { id, arena } of arenaMaps) {
    for (const o of arena.obstacles) {
      assert.ok(Math.abs(o.x) + o.r < arena.width / 2 && Math.abs(o.y) + o.r < arena.height / 2, `${id}: ${o.type} dentro da arena`);
    }
    for (const o of solids(arena)) assert.ok(Math.hypot(o.x, o.y) - o.r > 100, `${id}: ${o.type} longe do centro`);
  }
});

test('o herói não sai da arena', () => {
  for (const map of arenaMaps) {
    const { arena } = map;
    const game = newGame(map);
    walk(game, { x: 1, y: 0 }, 40);
    assert.ok(game.player.x < arena.width / 2, `${map.id}: leste`);
    walk(game, { x: 0, y: -1 }, 40);
    assert.ok(game.player.y > -arena.height / 2, `${map.id}: norte`);
  }
});

test('o herói não entra num obstáculo sólido', () => {
  for (const map of arenaMaps) {
    const o = solids(map.arena).find((s) => s.r >= 10 && Math.abs(s.x) < map.arena.width / 2 - 400);
    const game = newGame(map);
    game.player.x = o.x - 160;
    game.player.y = o.y;
    walk(game, { x: 1, y: 0 }, 3);
    const distance = Math.hypot(game.player.x - o.x, game.player.y - o.y);
    assert.ok(distance >= o.r + game.player.radius - 0.5, `${map.id}: ${o.type}, distância ${distance}`);
  }
});

test('obstáculo só de enfeite não bloqueia', () => {
  for (const map of arenaMaps) {
    const decor = map.arena.obstacles.find((o) => o.solid === false);
    if (!decor) continue;
    const game = newGame(map);
    game.player.x = decor.x - 80;
    game.player.y = decor.y;
    walk(game, { x: 1, y: 0 }, 1);
    assert.ok(game.player.x > decor.x - 80 + 100, `${map.id}: passou por ${decor.type}`);
  }
});

test('yokais respeitam os obstáculos e nascem dentro da arena, mesmo com o herói colado no muro', () => {
  for (const map of arenaMaps) {
    const { arena } = map;
    const game = newGame(map);
    const rock = solids(arena).find((o) => o.r >= 30 && Math.abs(o.x) < arena.width / 2 - 500);
    game.player.x = rock.x + 300;
    game.player.y = rock.y;
    game.spawnEnemy('oni', { x: rock.x - 200, y: rock.y });
    walk(game, { x: 0, y: 0 }, 5);
    const [enemy] = game.enemies;
    assert.ok(Math.hypot(enemy.x - rock.x, enemy.y - rock.y) >= rock.r + enemy.radius - 0.5, `${map.id}: yokai fora do obstáculo`);

    game.player.x = arena.width / 2 - 40;
    game.player.y = arena.height / 2 - 40;
    for (let i = 0; i < 300; i++) {
      const p = game.edgePoint((i / 300) * Math.PI * 2);
      assert.ok(Math.abs(p.x) <= arena.width / 2 && Math.abs(p.y) <= arena.height / 2, `${map.id}: ponto ${i}`);
    }
  }
});

test('mapas sem arena continuam infinitos', () => {
  const free = MAPS.find((m) => !m.arena);
  if (!free) return;
  const game = newGame(free);
  walk(game, { x: 1, y: 0 }, 30);
  assert.ok(game.player.x > 4000, 'passou de qualquer arena sem ser barrado');
});

test('o mapa de teste do Pátio continua marcado como teste', () => {
  assert.ok(mapById('patio').test);
});
