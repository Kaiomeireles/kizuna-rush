import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { AURAS, auraColor, beltIndex, chooseAura, dojoFraction, isAuraUnlocked, selectedAura } from '../js/auras.js';
import { DOJO_BELTS, HEROES, META_UPGRADES } from '../js/config.js';

const fullDojo = () => Object.fromEntries(META_UPGRADES.map((u) => [u.id, u.maxLevel]));
const hero = HEROES[0];

test('uma aura para cada faixa, mais a cor do herói', () => {
  assert.equal(AURAS.length, DOJO_BELTS.length + 1);
  assert.equal(new Set(AURAS.map((a) => a.id)).size, AURAS.length, 'ids únicos');
  AURAS.slice(1).forEach((aura, i) => assert.equal(aura.belt, i, `${aura.id} abre na faixa ${i}`));
  for (const aura of AURAS.slice(1)) assert.match(aura.color, /^#[0-9a-f]{6}$/);
});

test('save novo: só a cor do herói e a branca', () => {
  const save = { upgrades: {} };
  assert.equal(dojoFraction(save), 0);
  assert.equal(beltIndex(save), 0);
  assert.deepEqual(
    AURAS.filter((a) => isAuraUnlocked(save, a)).map((a) => a.id),
    ['padrao', 'branca'],
  );
  assert.equal(auraColor(save, hero), hero.color);
});

test('Dojo completo abre todas, até o carmim da Faixa Preta', () => {
  const save = { upgrades: fullDojo() };
  assert.equal(dojoFraction(save), 1);
  assert.equal(beltIndex(save), DOJO_BELTS.length - 1);
  assert.ok(AURAS.every((a) => isAuraUnlocked(save, a)));
  assert.equal(chooseAura(save, 'carmim'), true);
  assert.equal(auraColor(save, hero), '#ff2e63');
});

test('não escolhe aura fechada nem desconhecida', () => {
  const save = { upgrades: {} };
  assert.equal(chooseAura(save, 'azul'), false);
  assert.equal(chooseAura(save, 'nada'), false);
  assert.equal(save.aura, undefined);
  assert.equal(chooseAura(save, 'branca'), true);
  assert.equal(save.aura, 'branca');
});

test('aura salva que fechou (save mexido) volta à cor do herói', () => {
  const save = { upgrades: {}, aura: 'roxa' };
  assert.equal(selectedAura(save).id, 'padrao');
  assert.equal(auraColor(save, hero), hero.color);
});

test('o Dojo tem a caixa de cores', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="aura-list"/);
});
