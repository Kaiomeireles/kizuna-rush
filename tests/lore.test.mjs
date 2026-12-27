// Toda arma, yokai, passiva, herói e mapa precisa ter um texto de história. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { ENEMIES, HEROES, MAPS, PASSIVES, WEAPONS } = await import('../js/config.js');
const { LORE_ENEMIES, LORE_HEROES, LORE_MAPS, LORE_PASSIVES, LORE_WEAPONS } = await import('../js/lore.js');

const faltando = (ids, lore) => ids.filter((id) => !lore[id] || lore[id].length < 20);

test('toda arma, yokai, passiva, herói e mapa tem história', () => {
  assert.deepEqual(faltando(Object.keys(WEAPONS), LORE_WEAPONS), [], 'armas');
  assert.deepEqual(faltando(Object.keys(ENEMIES), LORE_ENEMIES), [], 'yokais');
  assert.deepEqual(faltando(Object.keys(PASSIVES), LORE_PASSIVES), [], 'passivas');
  assert.deepEqual(
    faltando(
      HEROES.map((h) => h.id),
      LORE_HEROES,
    ),
    [],
    'heróis',
  );
  assert.deepEqual(
    faltando(
      MAPS.map((m) => m.id),
      LORE_MAPS,
    ),
    [],
    'mapas',
  );
});
