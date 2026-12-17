// Joystick do celular: livre (aparece onde o dedo toca) ou fixo no canto de baixo à esquerda.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = { innerWidth: 800, innerHeight: 400, addEventListener() {} };
const { Input } = await import('../js/input.js');

const newInput = (fixed) => {
  const input = new Input({ addEventListener() {} });
  input.fixed = fixed;
  return input;
};
const touch = (input, x, y) => input.handlePointerDown({ pointerId: 1, clientX: x, clientY: y });
const drag = (input, x, y) => input.handlePointerMove({ pointerId: 1, clientX: x, clientY: y });

test('livre: o centro é onde o dedo tocou', () => {
  const input = newInput(false);
  touch(input, 500, 200);
  drag(input, 560, 200);
  assert.deepEqual(input.direction, { x: 1, y: 0 });
  assert.equal(input.joystickVisual.originX, 500);
  assert.equal(newInput(false).joystickVisual, null, 'sem toque, nada na tela');
});

test('fixo: o centro fica no canto e o toque já aponta a direção', () => {
  const input = newInput(true);
  const { x, y } = input.fixedOrigin();
  assert.ok(x < 200 && y > 200, 'canto de baixo à esquerda');
  touch(input, x, y - 60); // tocou acima do centro: anda para cima
  assert.equal(input.joystickVisual.originX, x);
  assert.ok(input.direction.y < -0.9);
});

test('fixo: parado ele aparece apagado, e a metade direita da tela não mexe nele', () => {
  const input = newInput(true);
  assert.equal(input.joystickVisual.idle, true);
  touch(input, 700, 200);
  assert.equal(input.joystick.active, false);
  assert.deepEqual(input.direction, { x: 0, y: 0 });
});
