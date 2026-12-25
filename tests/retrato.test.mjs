// Testes do modo retrato: em tela estreita a câmera se afasta, e os yokais nascem fora da visão maior.
// Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { HEROES, RUN, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { VIEW, viewZoom } = await import('../js/utils.js');

const quiet = { onLevelUp() {}, onGameOver() {} };

test('tela larga não muda a câmera', () => {
  assert.equal(viewZoom(1440), 1);
  assert.equal(viewZoom(VIEW.minWidth), 1);
  assert.equal(viewZoom(0), 1, 'antes do primeiro resize');
});

test('celular em pé vê pelo menos a largura mínima de mundo', () => {
  for (const width of [360, 390, 414, 500]) {
    const zoom = viewZoom(width);
    assert.ok(zoom < 1);
    assert.ok(Math.abs(width / zoom - VIEW.minWidth) < 1e-9, `${width}px mostra ${width / zoom}`);
  }
});

test('aparelho muito estreito para no zoom mínimo, para nada ficar pequeno demais', () => {
  assert.equal(viewZoom(200), VIEW.minZoom);
});

test('com a visão do retrato, o yokai que nasce de lado nasce fora da tela', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, quiet, mapById('asakusa'));
  const zoom = viewZoom(390);
  game.view.width = 390 / zoom;
  game.view.height = 844 / zoom;
  const side = game.edgePoint(0);
  assert.ok(side.x - game.player.x >= game.view.width / 2 + RUN.spawnRadiusPadding - 1e-6);
  assert.ok(side.x - game.player.x >= VIEW.minWidth / 2, 'longe o bastante para dar tempo de reagir');
});
