// Baú dourado: cai do chefe e dá 1 entre 3 recompensas raras, sem gastar nível.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { CHEST, CHEST_REWARDS, HEROES, MAPS, RUN, WEAPONS } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const newGame = () => {
  const offers = [];
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp: (choices) => offers.push(choices), onGameOver() {} }, MAPS[0]);
  game.view = { width: 960, height: 540 };
  game.spawnTimer = 999;
  game.bossIndex = game.map.bosses.length;
  game.eventIndex = Infinity;
  return { game, offers };
};

const killBoss = (game) => {
  const boss = game.map.bosses[0];
  game.spawnEnemy(boss.type, { x: game.player.x + 200, y: game.player.y });
  const enemy = game.enemies.at(-1);
  game.killEnemy(enemy);
  return enemy;
};

test('o chefe derrotado solta um baú dourado', () => {
  const { game } = newGame();
  killBoss(game);
  assert.equal(game.pickups.filter((p) => p.kind === 'chest').length, 1);
});

test('o baú não é puxado pelo ímã e abre quando o herói chega nele', () => {
  const { game, offers } = newGame();
  game.pickups.push({ kind: 'chest', x: game.player.x + 80, y: game.player.y });
  game.player.stats.magnet = 500;
  game.updatePickups(0.5);
  assert.equal(game.pickups[0].x, game.player.x + 80, 'o baú ficou parado');
  game.pickups[0].x = game.player.x + 10;
  game.update(0.016, { direction: { x: 0, y: 0 } });
  assert.equal(game.state, 'levelup');
  assert.equal(offers.length, 1);
  assert.equal(offers[0].length, 3);
  assert.ok(offers[0].every((c) => c.kind === 'chest' && CHEST_REWARDS[c.id]));
});

test('cada recompensa faz o que promete', () => {
  const { game } = newGame();
  game.player.hp = 5;
  game.applyChoice({ kind: 'chest', id: 'banquete' });
  assert.equal(game.player.hp, game.player.stats.maxHp);

  const coins = game.coins;
  game.applyChoice({ kind: 'chest', id: 'tesouro' });
  assert.equal(game.coins, coins + CHEST.coins);

  game.applyChoice({ kind: 'chest', id: 'kizuna' });
  assert.equal(game.ultimateCharge, RUN.ultimateCharge);

  const weapon = game.weapons[0];
  weapon.level = 1;
  game.applyChoice({ kind: 'chest', id: 'forja' });
  assert.equal(weapon.level, Math.min(1 + CHEST.forgeLevels, WEAPONS[weapon.id].levels.length));
  assert.equal(game.state, 'playing');
});

test('a Forja não aparece quando nenhuma arma pode subir', () => {
  const { game } = newGame();
  for (const w of game.weapons) w.level = WEAPONS[w.id].levels.length;
  for (let i = 0; i < 30; i++) assert.ok(!game.rollChestChoices().some((c) => c.id === 'forja'));
});

test('o baú não gasta nível: o nível pendente aparece logo depois', () => {
  const { game, offers } = newGame();
  game.pendingLevelUps = 1;
  game.chestsToOpen = 1;
  game.update(0.016, { direction: { x: 0, y: 0 } });
  assert.equal(game.choiceSource, 'chest');
  game.applyChoice({ kind: 'chest', id: 'tesouro' });
  assert.equal(game.state, 'levelup');
  assert.equal(game.choiceSource, 'level');
  assert.equal(game.pendingLevelUps, 1);
  assert.ok(offers.at(-1).every((c) => c.kind !== 'chest'));
});
