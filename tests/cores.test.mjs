// Testes do modo de cores para daltonismo. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };
const { COLOR_MODES, colors, nextColorMode, setColorMode } = await import('../js/cores.js');
const { loadSave } = await import('../js/storage.js');

const KEYS = ['damage', 'heal', 'hpHigh', 'hpMid', 'hpLow', 'hazard'];

test('todo modo tem as mesmas cores e um nome', () => {
  for (const [id, mode] of Object.entries(COLOR_MODES)) {
    assert.ok(mode.label, id);
    for (const key of KEYS) assert.ok(mode[key], `${id}: ${key}`);
    assert.equal(mode.hazard.length, 3);
  }
});

/** Canais de um tom #rrggbb. */
const rgb = (hex) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
};

test('no modo daltonismo, cura e dano se separam pelo azul, não só por vermelho e verde', () => {
  const { heal, damage, hpHigh, hpLow } = COLOR_MODES.daltonismo;
  // a cura (e a vida cheia) tem bem mais azul que o dano (e a vida baixa)
  assert.ok(rgb(heal).b - rgb(damage).b > 150);
  assert.ok(rgb(hpHigh).b - rgb(hpLow).b > 150);
});

test('setColorMode troca as cores em uso e volta ao padrão com um modo que não existe', () => {
  assert.equal(setColorMode('daltonismo'), 'daltonismo');
  assert.equal(colors.heal, COLOR_MODES.daltonismo.heal);
  assert.equal(setColorMode('nao-existe'), 'padrao');
  assert.equal(colors.heal, COLOR_MODES.padrao.heal);
  assert.equal(colors.mode, 'padrao');
});

test('o botão alterna entre os modos e o save novo começa no padrão', () => {
  assert.equal(nextColorMode('padrao'), 'daltonismo');
  assert.equal(nextColorMode('daltonismo'), 'padrao');
  assert.equal(loadSave().colorMode, 'padrao');
});
