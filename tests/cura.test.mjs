// Testes do onigiri que os yokais comuns soltam. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { ENEMIES, HEAL_DROP, HEROES } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const newGame = () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.view = { width: 800, height: 450 };
  game.spawnTimer = 999;
  return game;
};
const kill = (game, type) => {
  game.spawnEnemy(type, { x: 200, y: 0 });
  game.damageEnemy(game.enemies.at(-1), 99999);
  game.enemies.length = 0; // limpa a lista: o limite de yokais vivos não pode atrapalhar a contagem
};
const heals = (game) => game.pickups.filter((p) => p.kind === 'heal');

test('toda a cura dos yokais comuns é pequena e há uma chance para cada tipo', () => {
  assert.ok(HEAL_DROP.value <= 5, 'cura mínima');
  for (const id of Object.keys(ENEMIES)) {
    if (ENEMIES[id].boss) continue;
    assert.ok(HEAL_DROP.chance[id] > 0 && HEAL_DROP.chance[id] <= 0.15, `${id} tem uma chance baixa`);
  }
});

test('com a vida machucada, os yokais soltam onigiris pequenos de vez em quando', () => {
  const game = newGame();
  game.player.hp = 10;
  for (let i = 0; i < 600; i++) kill(game, 'oni');
  const drops = heals(game);
  assert.ok(drops.length >= 4 && drops.length <= 60, `${drops.length} de 600 (esperado ~24, ou 4%)`);
  assert.ok(drops.every((p) => p.value === HEAL_DROP.value));
});

test('com a vida cheia nada cai, e o onigiri cura o valor pequeno ao pegar', () => {
  const game = newGame();
  for (let i = 0; i < 300; i++) kill(game, 'oni');
  assert.equal(heals(game).length, 0, 'vida cheia: nada cai');

  game.player.hp = 10;
  game.collect({ kind: 'heal', value: HEAL_DROP.value });
  assert.equal(game.player.hp, 10 + HEAL_DROP.value);
});
