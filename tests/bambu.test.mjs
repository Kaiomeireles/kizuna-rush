import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ABILITY_ART, MAX_PASSIVE_LEVEL, PASSIVES } from '../js/config.js';

const statsBase = (armor = 0) => ({ armor });

test('Armadura de Bambu corta 6% do dano por nível', () => {
  const s = statsBase();
  PASSIVES.bambu.apply(s);
  assert.ok(Math.abs(s.armor - 0.06) < 1e-9);
});

test('Armadura de Bambu soma com a Couraça do Dojo sem passar de 100%', () => {
  const s = statsBase(0.05);
  for (let i = 0; i < MAX_PASSIVE_LEVEL; i++) PASSIVES.bambu.apply(s);
  const passa = 1 - s.armor;
  assert.ok(Math.abs(passa - 0.95 * 0.94 ** MAX_PASSIVE_LEVEL) < 1e-9);
  assert.ok(s.armor > 0.3 && s.armor < 0.4, `armadura no máximo: ${s.armor}`);
});

test('Armadura de Bambu tem ícone', () => {
  assert.ok(existsSync(new URL(`../${ABILITY_ART.iconPath}/bambu.png`, import.meta.url)));
});

test('Kusarigama no nível 5 com a Armadura de Bambu evolui para a Corrente de Ryūjin', async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem: () => {} };
  const { EVOLUTIONS, HEROES, WEAPONS } = await import('../js/config.js');
  const { Game } = await import('../js/game.js');
  assert.ok(EVOLUTIONS.some((e) => e.weapon === 'kusarigama' && e.passive === 'bambu' && e.into === 'ryujin'));
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.spawnTimer = 999;
  game.weapons = [{ id: 'kusarigama', level: 5, timer: 0 }];
  game.passives.bambu = 1;
  const choices = game.rollChoices();
  assert.equal(choices[0].kind, 'evolution');
  assert.equal(choices[0].id, 'ryujin');
  assert.ok(existsSync(new URL(`../assets/sprites/armas/ryujin.png`, import.meta.url)));
  assert.ok(WEAPONS.ryujin.levels[0].count > WEAPONS.kusarigama.levels[4].count);
});

test('a foice da Corrente de Ryūjin sai maior e com a corrente de jade', async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem: () => {} };
  const { HEROES } = await import('../js/config.js');
  const { Game } = await import('../js/game.js');
  const { updateWeapon } = await import('../js/weapons.js');
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.spawnTimer = 999;
  game.enemies = [];
  game.projectiles = [];
  game.weapons = [{ id: 'ryujin', level: 1, timer: 0 }];
  game.spawnEnemy('hitodama', { x: game.player.x + 100, y: game.player.y });
  updateWeapon(game.weapons[0], game, 0.016);
  const foices = game.projectiles.filter((p) => p.kind === 'kusari');
  assert.equal(foices.length, 5);
  assert.equal(foices[0].radius, 22);
  assert.equal(foices[0].color, '#7dffc4');
});
