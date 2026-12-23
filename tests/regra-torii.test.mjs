// Testes da regra especial de Kyoto: dentro dos corredores de torii o herói corre mais e os yokais andam
// mais devagar. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { HEROES, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { KYOTO_ARENA } = await import('../js/data/kyoto.js');

const quiet = { onLevelUp() {}, onGameOver() {} };
const kyoto = mapById('kyoto');

test('Kyoto tem regra especial e as zonas ficam entre as pernas dos portões', () => {
  const { rule } = kyoto;
  assert.ok(rule && rule.text && rule.heroSpeed > 1 && rule.yokaiSpeed < 1);
  const legs = KYOTO_ARENA.obstacles.filter((o) => o.type === 'toriiG' && o.draw === false);
  for (const zone of rule.zones) {
    // nenhuma perna de torii (colisão) entra na zona: o corredor é livre por dentro
    for (const leg of legs) {
      const inside = Math.abs(leg.x - zone.x) < zone.w / 2 + leg.r && Math.abs(leg.y - zone.y) < zone.h / 2 + leg.r;
      if (inside) assert.ok(Math.abs(leg.x) - leg.r >= zone.w / 2, `perna em ${leg.x},${leg.y}`);
    }
  }
});

test('inRuleZone só vale dentro do corredor, e Asakusa não tem zonas', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, kyoto);
  assert.equal(game.inRuleZone(0, 541), true);
  assert.equal(game.inRuleZone(0, -400), true);
  assert.equal(game.inRuleZone(300, 541), false);
  assert.equal(game.inRuleZone(0, 0), false);
  const asakusa = new Game(HEROES[0], { upgrades: {} }, quiet, mapById('asakusa'));
  assert.equal(asakusa.inRuleZone(0, 541), false);
});

test('o herói anda mais rápido dentro do corredor e avisa uma vez', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, kyoto);
  game.player.x = 0;
  game.player.y = 0;
  game.updatePlayer(0.01, { x: 1, y: 0 });
  const outside = game.player.vx;
  game.player.x = 0;
  game.player.y = 541;
  game.updatePlayer(0.01, { x: 1, y: 0 });
  assert.ok(Math.abs(game.player.vx - outside * kyoto.rule.heroSpeed) < 1e-9);
  const warnings = game.texts.filter((t) => t.text === kyoto.rule.name).length;
  game.updatePlayer(0.01, { x: 1, y: 0 });
  assert.equal(warnings, 1);
  assert.equal(game.texts.filter((t) => t.text === kyoto.rule.name).length, 1);
});
