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
