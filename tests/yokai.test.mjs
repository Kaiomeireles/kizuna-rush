// Testes do comportamento da Kitsune e do Tengu. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { ENEMIES, HEROES, WAVES } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const STEP = 1 / 60;
const newGame = () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.spawnTimer = 999; // só os yokais do teste
  return game;
};
const run = (game, seconds) => {
  for (let t = 0; t < seconds; t += STEP) game.update(STEP, { direction: { x: 0, y: 0 } });
};

test('Kitsune e Tengu existem e entram nas ondas', () => {
  for (const id of ['kitsune', 'tengu']) {
    assert.ok(ENEMIES[id], id);
    assert.ok(
      WAVES.some((wave) => wave.pool.includes(id)),
      `${id} aparece em alguma onda`,
    );
  }
});

test('Kitsune some, reaparece longe do herói e fica intocável enquanto materializa', () => {
  const game = newGame();
  game.spawnEnemy('kitsune', { x: 300, y: 0 });
  const kitsune = game.enemies[0];
  kitsune.timer = 0.01; // some logo
  run(game, 0.1);
  assert.equal(kitsune.phased, true);
  const hp = kitsune.hp;
  game.damageEnemy(kitsune, 50);
  assert.equal(kitsune.hp, hp, 'sumida não leva dano');
  assert.equal(game.nearestEnemy(game.player, 1000), null, 'sumida não é alvo');

  const blink = ENEMIES.kitsune.blink;
  run(game, blink.vanish + 0.1);
  assert.equal(kitsune.mode, 'emerge', 'materializando no ponto novo');
  assert.equal(kitsune.phased, true, 'sem dar nem levar dano enquanto materializa');
  const d = Math.hypot(kitsune.x - game.player.x, kitsune.y - game.player.y);
  assert.ok(d >= blink.distance[0] * 0.85, `reapareceu a ${Math.round(d)}px, longe do alcance de contato`);

  run(game, blink.emerge + 0.1);
  assert.equal(kitsune.mode, 'walk');
  assert.equal(kitsune.phased, false);
});

test('a Kitsune nunca reaparece colada no herói, nem com ele junto ao muro', () => {
  const game = newGame();
  game.arena = { width: 1200, height: 900, obstacles: [], margin: 100 };
  game.player.x = 480; // perto do muro leste
  game.player.y = 0;
  const blink = ENEMIES.kitsune.blink;
  const kitsune = { radius: ENEMIES.kitsune.radius };
  for (let i = 0; i < 300; i++) {
    const p = game.blinkPoint(kitsune, blink);
    assert.ok(
      Math.hypot(p.x - game.player.x, p.y - game.player.y) > 150,
      `ponto ${i} a ${Math.round(Math.hypot(p.x - game.player.x, p.y - game.player.y))}px`,
    );
  }
});

test('Tengu avisa parado e depois mergulha em linha reta', () => {
  const game = newGame();
  game.spawnEnemy('tengu', { x: 400, y: 0 });
  const tengu = game.enemies[0];
  tengu.timer = 0.01;
  run(game, 0.05);
  assert.equal(tengu.mode, 'warn');
  const parado = { x: tengu.x, y: tengu.y };
  run(game, 0.3);
  assert.deepEqual({ x: tengu.x, y: tengu.y }, parado, 'no aviso fica parado');

  run(game, ENEMIES.tengu.dash.warn);
  assert.equal(tengu.mode, 'dash');
  const antes = { x: tengu.x, y: tengu.y };
  run(game, 0.2);
  assert.ok(Math.abs(tengu.y - antes.y) < 1, 'mergulho em linha reta');
  assert.ok(Math.abs(tengu.x - antes.x) > ENEMIES.tengu.dash.speed * 0.15, 'mergulho é rápido');

  run(game, 0.6);
  assert.equal(tengu.mode, 'walk');
});
