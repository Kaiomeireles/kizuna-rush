// Testes da Jorōgumo, a chefe aranha: teias que deixam o herói lento e a rede que o prende.
// Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { ENEMIES, HEROES, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const quiet = { onLevelUp() {}, onGameOver() {} };
const attack = ENEMIES.jorogumo.attack;

function arena() {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, mapById('asakusa'));
  game.enemies.length = 0;
  game.hazards.length = 0;
  game.player.x = 0;
  game.player.y = 0;
  return game;
}

function spawnBoss(game, x = 300, y = 0) {
  game.spawnEnemy('jorogumo', { x, y });
  return game.enemies.at(-1);
}

/** Roda só as marcas no chão (sem yokais nem armas), para o teste não depender do resto da partida. */
function tickHazards(game, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) game.updateHazards(1 / 60);
}

test('Jorōgumo é chefe e tem os números das teias', () => {
  const def = ENEMIES.jorogumo;
  assert.equal(def.boss, true);
  assert.equal(attack.kind, 'teia');
  assert.ok(attack.webSlow > 0 && attack.webSlow < 1);
  assert.ok(attack.rootTime > 0 && attack.rootTime < 2, 'preso por pouco tempo');
  assert.ok(ENEMIES[attack.summonType]);
});

test('o leque de teias avisa no chão e depois vira teia que dura', () => {
  const game = arena();
  const boss = spawnBoss(game);
  game.spiderAttack(boss, 0);
  const webs = game.hazards.filter((h) => h.web > 0);
  assert.equal(webs.length, attack.webCount);
  assert.ok(webs.every((h) => h.state === 'warning'));
  tickHazards(game, attack.webDelay + 0.1);
  assert.ok(webs.every((h) => h.state === 'web'));
  tickHazards(game, attack.webDuration);
  assert.ok(webs.every((h) => h.dead));
});

test('dentro da teia o herói anda mais devagar', () => {
  const game = arena();
  game.updatePlayer(0.01, { x: 1, y: 0 });
  const free = game.player.vx;
  game.player.x = 0;
  game.addHazard({ x: 0, y: 0, radius: 80, delay: 0.01, damage: 0, web: 5, slow: attack.webSlow });
  tickHazards(game, 0.05);
  game.updatePlayer(0.01, { x: 1, y: 0 });
  assert.ok(Math.abs(game.player.vx - free * attack.webSlow) < 1e-6);
});

test('a rede que pega o herói prende por um instante, e fora dela nada acontece', () => {
  const game = arena();
  const boss = spawnBoss(game);
  game.spiderAttack(boss, 1);
  const net = game.hazards.find((h) => h.root > 0);
  assert.ok(net);
  tickHazards(game, attack.netDelay + 0.05);
  assert.ok(game.player.rooted > 0);
  game.updatePlayer(0.01, { x: 1, y: 0 });
  assert.equal(game.player.vx, 0);
  game.updatePlayer(attack.rootTime, { x: 1, y: 0 });
  game.updatePlayer(0.01, { x: 1, y: 0 });
  assert.ok(game.player.vx > 0, 'solta depois do tempo');

  const far = arena();
  far.spiderAttack(spawnBoss(far), 1);
  far.player.x = 1000; // fugiu da rede
  tickHazards(far, attack.netDelay + 0.05);
  assert.equal(far.player.rooted, 0);
});

test('o terceiro ataque chama yokais e solta teia sob o herói', () => {
  const game = arena();
  const boss = spawnBoss(game);
  const before = game.enemies.length;
  game.spiderAttack(boss, 2);
  assert.equal(game.enemies.length - before, attack.summon);
  assert.ok(game.hazards.some((h) => h.web > 0 && h.x === 0 && h.y === 0));
});

test('Kyoto alterna Gashadokuro e Jorōgumo, e a aranha fica mais forte no fim', () => {
  const kyoto = mapById('kyoto');
  const spiders = kyoto.bosses.filter((b) => b.type === 'jorogumo');
  assert.equal(spiders.length, 2);
  assert.ok(kyoto.bosses.some((b) => b.type === 'gashadokuro'));
  assert.ok(spiders[1].hpMult > spiders[0].hpMult);
});
