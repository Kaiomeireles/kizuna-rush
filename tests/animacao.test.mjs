import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HIT_FLASH, HURT_TIME, hurtPose } from '../js/utils.js';

test('sem golpe não há pose', () => {
  assert.equal(hurtPose(0, HURT_TIME), null);
  assert.equal(hurtPose(-1, HURT_TIME), null);
});

test('no meio do golpe o corpo achata e alarga, e volta ao normal no fim', () => {
  const meio = hurtPose(HURT_TIME / 2, HURT_TIME);
  assert.ok(meio.scaleX > 1.15 && meio.scaleY < 0.86);
  const fim = hurtPose(0.0001, HURT_TIME);
  assert.ok(Math.abs(fim.scaleX - 1) < 0.01 && Math.abs(fim.scaleY - 1) < 0.01);
});

test('yokais e chefes balançam menos que o herói', () => {
  const heroi = hurtPose(HIT_FLASH / 2, HIT_FLASH, 1);
  const yokai = hurtPose(HIT_FLASH / 2, HIT_FLASH, 0.7);
  const chefe = hurtPose(HIT_FLASH / 2, HIT_FLASH, 0.35);
  assert.ok(heroi.scaleX > yokai.scaleX && yokai.scaleX > chefe.scaleX);
});

test('o golpe usa os mesmos tempos do jogo', async () => {
  const { readFileSync } = await import('node:fs');
  const game = readFileSync(new URL('../js/game.js', import.meta.url), 'utf8');
  assert.match(game, /hurtTimer = HURT_TIME/);
  assert.match(game, /hitFlash = HIT_FLASH/);
});
