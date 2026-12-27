import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHaptics, HURT_BUZZ_MS, HURT_COOLDOWN_MS } from '../js/haptics.js';

function fakeDevice() {
  const calls = [];
  return { calls, vibrate: (pattern) => (calls.push(pattern), true) };
}

test('vibra ao tomar dano com a duração curta', () => {
  const device = fakeDevice();
  const haptics = createHaptics(device, () => 1000);
  assert.equal(haptics.hurt(), true);
  assert.deepEqual(device.calls, [HURT_BUZZ_MS]);
});

test('golpes seguidos dentro do intervalo não vibram de novo', () => {
  const device = fakeDevice();
  let clock = 1000;
  const haptics = createHaptics(device, () => clock);
  haptics.hurt();
  clock += HURT_COOLDOWN_MS - 1;
  assert.equal(haptics.hurt(), false);
  clock += 1;
  assert.equal(haptics.hurt(), true);
  assert.equal(device.calls.length, 2);
});

test('sem suporte a vibração não faz nada e não quebra', () => {
  const haptics = createHaptics({});
  assert.equal(haptics.supported, false);
  assert.equal(haptics.hurt(), false);
  assert.equal(createHaptics(undefined).hurt(), false);
});

test('se o navegador recusar a vibração, o jogo segue', () => {
  const haptics = createHaptics({
    vibrate: () => {
      throw new Error('bloqueado');
    },
  });
  assert.equal(haptics.hurt(), false);
});
