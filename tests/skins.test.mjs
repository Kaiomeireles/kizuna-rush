import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { HEROES, SKINS, SKIN_RARITIES } from '../js/config.js';
import { buySkin, equipSkin, equippedSkin, heroSpriteId, skinCount, skinSheetPath, skinsOfHero } from '../js/skins.js';

const save = (extra = {}) => ({ coins: 0, ownedSkins: {}, skins: {}, ...extra });

test('cada herói tem 11 skins: 3 comuns e 2 de cada outra raridade, com ids únicos', () => {
  assert.equal(new Set(SKINS.map((s) => s.id)).size, SKINS.length);
  const expected = { comum: 3, incomum: 2, rara: 2, epica: 2, lendaria: 2 };
  for (const hero of HEROES) {
    const list = skinsOfHero(hero.id);
    assert.equal(list.length, 11);
    for (const rarity of Object.keys(SKIN_RARITIES)) {
      assert.equal(list.filter((s) => s.rarity === rarity).length, expected[rarity], `${hero.id} ${rarity}`);
    }
    for (const skin of list) assert.ok(skin.id.startsWith(`${hero.id}-`));
  }
});

test('o preço sobe com a raridade', () => {
  const prices = Object.values(SKIN_RARITIES).map((r) => r.price);
  assert.deepEqual(
    prices,
    [...prices].sort((a, b) => a - b),
  );
});

test('as skins do jogo e as do Blender (skins_data.py) são as mesmas', () => {
  const py = readFileSync(new URL('../tools/blender/skins_data.py', import.meta.url), 'utf8');
  const ids = [...py.matchAll(/^    '([a-z]+-[a-z]+)': dict\(hero='(\w+)', rarity='(\w+)'/gm)].map((m) => `${m[1]}:${m[3]}`);
  assert.deepEqual(ids.sort(), SKINS.map((s) => `${s.id}:${s.rarity}`).sort());
});

test('os arquivos de arte de todas as skins existem', () => {
  for (const skin of SKINS) {
    for (const file of ['idle.png', 'run.png', 'menu.webp']) {
      assert.ok(existsSync(new URL(`../${skinSheetPath(skin, file)}`, import.meta.url)), `${skin.id}/${file}`);
    }
  }
});

test('comprar desconta as moedas e só uma vez', () => {
  const s = save({ coins: 5000 });
  assert.deepEqual(buySkin(s, 'akari-yuki'), { ok: true, price: 1000 });
  assert.equal(s.coins, 4000);
  assert.equal(buySkin(s, 'akari-yuki').reason, 'owned');
  assert.equal(s.coins, 4000);
});

test('sem moedas não compra e não mexe no save', () => {
  const s = save({ coins: 2999 });
  assert.equal(buySkin(s, 'akari-asagi').reason, 'coins');
  assert.equal(s.coins, 2999);
  assert.deepEqual(s.ownedSkins, {});
  assert.equal(buySkin(s, 'nao-existe').reason, 'unknown');
});

test('só veste skin comprada e do próprio herói', () => {
  const s = save({ coins: 99000 });
  assert.equal(equipSkin(s, 'akari', 'akari-kyubi'), false);
  buySkin(s, 'akari-kyubi');
  assert.equal(equipSkin(s, 'daichi', 'akari-kyubi'), false);
  assert.equal(equipSkin(s, 'akari', 'akari-kyubi'), true);
  assert.equal(equippedSkin(s, 'akari').id, 'akari-kyubi');
  assert.equal(heroSpriteId(s, 'akari'), 'akari/skins/akari-kyubi');
  assert.equal(heroSpriteId(s, 'daichi'), 'daichi');
  equipSkin(s, 'akari', null);
  assert.equal(heroSpriteId(s, 'akari'), 'akari');
});

test('save com skin vestida mas não comprada volta ao uniforme original', () => {
  const s = save({ skins: { akari: 'akari-kyubi' } });
  assert.equal(equippedSkin(s, 'akari'), null);
  assert.equal(heroSpriteId(s, 'akari'), 'akari');
  assert.deepEqual(skinCount(s), { owned: 0, total: SKINS.length });
});
