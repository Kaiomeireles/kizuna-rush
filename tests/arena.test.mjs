// Testes da arena fechada com obstáculos (mapa Pátio da Academia). Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { HEROES, PROPS, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const map = mapById('patio');
const { arena } = map;
const newGame = (m = map) => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} }, m);
  game.view = { width: 800, height: 450 };
  game.spawnTimer = 999;
  return game;
};
const walk = (game, direction, seconds) => {
  for (let i = 0; i < seconds * 60; i++) game.update(1 / 60, { direction });
};

test('o mapa de teste existe, é marcado como teste e tem arte no repositório', () => {
  assert.ok(map.test && map.id === 'patio');
  assert.ok(existsSync(new URL(`../${arena.image}`, import.meta.url)), 'imagem do chão');
  for (const type of new Set(arena.obstacles.map((o) => o.type))) {
    if (type === 'lago') continue; // o lago faz parte do chão
    assert.ok(PROPS.size[type], `tamanho do prop ${type}`);
    assert.ok(existsSync(new URL(`../${PROPS.path}/${type}.png`, import.meta.url)), `arquivo do prop ${type}`);
  }
});

test('todo obstáculo cabe na arena e o centro, onde o herói começa, está livre', () => {
  for (const o of arena.obstacles) {
    assert.ok(Math.abs(o.x) + o.r < arena.width / 2 && Math.abs(o.y) + o.r < arena.height / 2, `${o.type} dentro da arena`);
    assert.ok(Math.hypot(o.x, o.y) - o.r > 120, `${o.type} longe do centro`);
  }
});

test('o herói não sai da arena', () => {
  const game = newGame();
  game.player.stats.maxHp = 1e9;
  game.player.hp = 1e9;
  walk(game, { x: 1, y: 0 }, 30);
  assert.ok(game.player.x < arena.width / 2);
  walk(game, { x: 0, y: -1 }, 30);
  assert.ok(game.player.y > -arena.height / 2);
});

test('o herói não entra num obstáculo', () => {
  const game = newGame();
  const pillar = arena.obstacles.find((o) => o.type === 'pilar');
  game.player.x = pillar.x - 200;
  game.player.y = pillar.y;
  walk(game, { x: 1, y: 0 }, 4);
  const distance = Math.hypot(game.player.x - pillar.x, game.player.y - pillar.y);
  assert.ok(distance >= pillar.r + game.player.radius - 0.5, `distância ${distance}`);
});

test('yokais também respeitam os obstáculos e a arena', () => {
  const game = newGame();
  game.player.stats.maxHp = 1e9;
  game.player.hp = 1e9;
  const rock = arena.obstacles.find((o) => o.type === 'pedra');
  game.player.x = rock.x + 300;
  game.player.y = rock.y;
  game.spawnEnemy('oni', { x: rock.x - 200, y: rock.y });
  walk(game, { x: 0, y: 0 }, 5);
  const [enemy] = game.enemies;
  assert.ok(Math.hypot(enemy.x - rock.x, enemy.y - rock.y) >= rock.r + enemy.radius - 0.5);
});

test('yokais sempre nascem dentro da arena, mesmo com o herói colado no muro', () => {
  const game = newGame();
  game.player.stats.maxHp = 1e9;
  game.player.hp = 1e9;
  game.player.x = arena.width / 2 - 40;
  game.player.y = arena.height / 2 - 40;
  for (let i = 0; i < 400; i++) {
    const p = game.edgePoint((i / 400) * Math.PI * 2);
    assert.ok(Math.abs(p.x) <= arena.width / 2 && Math.abs(p.y) <= arena.height / 2, `ponto ${i}`);
  }
});

test('mapas sem arena continuam infinitos', () => {
  const game = newGame(mapById('asakusa'));
  game.player.stats.maxHp = 1e9;
  game.player.hp = 1e9;
  walk(game, { x: 1, y: 0 }, 20);
  assert.ok(game.player.x > arena.width / 2, 'passou do tamanho da arena sem ser barrado');
});
