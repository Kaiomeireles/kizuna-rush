// Testes da Ōmukade, a chefe centopeia do canal de Dōtonbori: cerco com uma saída, investida em fila e kappa.
// Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { ENEMIES, HEROES, YOKAI_SPRITES, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { LORE_ENEMIES } = await import('../js/lore.js');

const quiet = { onLevelUp() {}, onGameOver() {} };
const attack = ENEMIES.omukade.attack;

function arena() {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, mapById('asakusa'));
  game.enemies.length = 0;
  game.hazards.length = 0;
  game.player.x = 0;
  game.player.y = 0;
  game.player.vx = 0;
  game.player.vy = 0;
  return game;
}

function spawnBoss(game, x = 300, y = 0) {
  game.spawnEnemy('omukade', { x, y });
  return game.enemies.at(-1);
}

test('Ōmukade é chefe, tem lore e espera o modelo do Blender', () => {
  assert.equal(ENEMIES.omukade.boss, true);
  assert.equal(attack.kind, 'cerco');
  assert.ok(ENEMIES[attack.summonType]);
  assert.ok(LORE_ENEMIES.omukade);
  assert.ok(YOKAI_SPRITES.pending.includes('omukade'), 'sem PNG, desenha a forma simples');
});

test('cerco fecha o herói com marcas e deixa uma saída', () => {
  const game = arena();
  const boss = spawnBoss(game);
  game.centipedeAttack(boss, 0);
  assert.equal(game.hazards.length, attack.coilCount - attack.coilGap);
  for (const h of game.hazards) {
    assert.ok(Math.abs(Math.hypot(h.x, h.y) - attack.coilDistance) < 1, 'marcas em volta do herói');
    assert.ok(h.delay > 0, 'sempre avisa antes');
  }
  // A saída: o maior vão entre marcas vizinhas é bem maior que o resto.
  const angles = game.hazards.map((h) => Math.atan2(h.y, h.x)).sort((a, b) => a - b);
  const gaps = angles.map((a, i) => (i ? a - angles[i - 1] : a + 2 * Math.PI - angles.at(-1)));
  const step = (2 * Math.PI) / attack.coilCount;
  assert.ok(Math.max(...gaps) > step * attack.coilGap, 'tem por onde sair');
  // A saída cabe o herói passando entre as marcas das pontas.
  const exit = 2 * attack.coilDistance * Math.sin(Math.max(...gaps) / 2) - 2 * attack.coilRadius;
  assert.ok(exit > game.player.radius * 2, 'a saída é larga o bastante');
});

test('investida é uma fila do chefe até depois do herói, em sequência', () => {
  const game = arena();
  const boss = spawnBoss(game, 300, 0);
  game.centipedeAttack(boss, 1);
  const xs = game.hazards.map((h) => h.x);
  assert.ok(Math.min(...xs) < 0, 'passa do herói');
  assert.ok(
    game.hazards.every((h) => Math.abs(h.y) < 1),
    'linha reta na direção do herói',
  );
  const delays = game.hazards.map((h) => h.delay);
  assert.ok(
    delays.every((d, i) => !i || d > delays[i - 1]),
    'explode da cabeça para a cauda',
  );
  // Quem fica parado na linha leva dano.
  const hp = game.player.hp;
  for (let t = 0; t < 3; t += 1 / 60) game.updateHazards(1 / 60);
  assert.ok(game.player.hp < hp);
});

test('terceiro ataque chama kappa e marca o chão sob o herói', () => {
  const game = arena();
  const boss = spawnBoss(game);
  game.centipedeAttack(boss, 2);
  assert.equal(game.enemies.filter((e) => e.type === 'kappa').length, attack.summon);
  assert.equal(game.hazards.length, 1);
  assert.ok(game.hazards[0].pool > 0);
});

test('Ōmukade é a dona do canal de Dōtonbori e não aparece nos outros mapas', () => {
  const canal = mapById('dotonbori').bosses.filter((b) => b.type === 'omukade');
  assert.ok(canal.length >= 1);
  assert.ok(canal.at(-1).at === Math.max(...mapById('dotonbori').bosses.map((b) => b.at)), 'fecha a noite');
  for (const id of ['asakusa', 'kyoto']) assert.ok(!mapById(id).bosses.some((b) => b.type === 'omukade'), id);
});
