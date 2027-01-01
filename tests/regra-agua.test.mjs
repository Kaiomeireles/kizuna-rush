// Testes da regra de água (mapa com canal): zonas com buracos (pontes), herói mais lento dentro e yokais
// que nadam com a sua própria velocidade. Usa um mapa de mentira, para valer para qualquer mapa com canal.
// Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { HEROES, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const quiet = { onLevelUp() {}, onGameOver() {} };
const canal = {
  ...mapById('asakusa'),
  id: 'canal-teste',
  arena: null,
  rule: {
    id: 'canal',
    name: 'Água do canal',
    text: 'Na água o herói anda mais devagar.',
    heroSpeed: 0.7,
    yokaiSpeed: 0.8,
    swimmers: { kappa: 1.3 },
    color: '#4cc3ff',
    tint: [76, 195, 255],
    zones: [{ x: 0, y: 0, w: 2000, h: 160 }],
    gaps: [{ x: 300, y: 0, w: 120, h: 200 }],
  },
};

test('a água vale no canal, mas não em cima da ponte', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, canal);
  assert.equal(game.inRuleZone(0, 0), true);
  assert.equal(game.inRuleZone(-900, 70), true);
  assert.equal(game.inRuleZone(300, 0), false, 'ponte');
  assert.equal(game.inRuleZone(0, 200), false, 'fora do canal');
});

test('na água o herói fica mais lento e o aviso sai uma vez, na cor da regra', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, canal);
  game.player.x = 0;
  game.player.y = 400;
  game.updatePlayer(0.01, { x: 1, y: 0 });
  const dry = game.player.vx;
  game.player.x = 0;
  game.player.y = 0;
  game.updatePlayer(0.01, { x: 1, y: 0 });
  assert.ok(Math.abs(game.player.vx - dry * 0.7) < 1e-9);
  game.updatePlayer(0.01, { x: 1, y: 0 });
  const intro = game.texts.filter((t) => t.text === 'Água do canal');
  assert.equal(intro.length, 1);
  assert.equal(intro[0].color, '#4cc3ff');
});

test('yokais andam mais devagar na água, o kappa nada mais rápido e chefes não mudam', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, canal);
  const at = (type, x, y) => ({ type, x, y, def: { boss: type === 'gashadokuro' } });
  assert.equal(game.ruleSpeedFor(at('oni', 0, 0)), 0.8);
  assert.equal(game.ruleSpeedFor(at('kappa', 0, 0)), 1.3);
  assert.equal(game.ruleSpeedFor(at('gashadokuro', 0, 0)), 1);
  assert.equal(game.ruleSpeedFor(at('oni', 300, 0)), 1, 'na ponte');
  assert.equal(game.ruleSpeedFor(at('kappa', 0, 500)), 1, 'fora da água');
});
