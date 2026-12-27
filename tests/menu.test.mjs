// O menu é HTML + JS ligados por ids: se um id some do HTML, o botão morre calado. Estes testes pegam isso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const idsInHtml = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const read = (file) => readFileSync(new URL(`../js/${file}`, import.meta.url), 'utf8');

test('todo id que o main.js e o ui.js procuram existe no index.html', () => {
  const missing = [];
  for (const file of ['main.js', 'ui.js']) {
    const source = read(file);
    const createdByJs = new Set([...source.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])); // ex.: o ranking mundial do fim de jogo
    for (const match of source.matchAll(/(?:getElementById|\$)\('([a-z0-9-]+)'\)/g)) {
      if (!idsInHtml.has(match[1]) && !createdByJs.has(match[1])) missing.push(`${file}: ${match[1]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('cada tela do ui.js existe no HTML', () => {
  const screens = read('ui.js')
    .match(/const SCREENS = \[([^\]]+)\]/)[1]
    .match(/'([a-z]+)'/g)
    .map((s) => s.slice(1, -1));
  for (const name of screens) assert.ok(idsInHtml.has(`screen-${name}`), `screen-${name}`);
});

test('todo mapa tem a miniatura usada no menu', async () => {
  const { MAPS } = await import('../js/config.js');
  for (const map of MAPS) {
    assert.ok(existsSync(new URL(`../assets/maps/mini/${map.id}.jpg`, import.meta.url)), `miniatura de ${map.id}`);
    assert.ok(existsSync(new URL(`../assets/maps/fundo/${map.id}.jpg`, import.meta.url)), `fundo desfocado de ${map.id}`);
  }
});

test('todo herói tem arte animada e os atributos que a ficha mostra', async () => {
  const { HEROES, SPRITES, WEAPONS } = await import('../js/config.js');
  for (const hero of HEROES) {
    assert.ok(SPRITES.heroes.includes(hero.id), `sprite de ${hero.id}`);
    assert.ok(existsSync(new URL(`../assets/sprites/heroes/${hero.id}/menu.webp`, import.meta.url)), `folha grande do menu de ${hero.id}`);
    for (const key of ['maxHp', 'speed', 'damage', 'area', 'cooldown']) assert.ok(hero.stats[key] > 0, `${hero.id}.${key}`);
    assert.ok(WEAPONS[hero.weapon], `arma de ${hero.id}`);
    assert.ok(existsSync(new URL(`../assets/sprites/heroes/${hero.id}/idle.png`, import.meta.url)));
  }
});

test('a direção do herói acompanha o ponteiro, nos 8 sentidos', async () => {
  globalThis.window = { addEventListener() {} };
  const { directionOf } = await import('../js/menu-stage.js');
  assert.equal(directionOf(1, 0), 0); // leste
  assert.equal(directionOf(1, 1), 1); // sudeste
  assert.equal(directionOf(0, 1), 2); // sul
  assert.equal(directionOf(-1, 1), 3);
  assert.equal(directionOf(-1, 0), 4); // oeste
  assert.equal(directionOf(-1, -1), 5);
  assert.equal(directionOf(0, -1), 6); // norte
  assert.equal(directionOf(1, -1), 7);
});

test('urls de imagem dentro do JavaScript para variáveis do CSS são absolutas (o CSS resolve relativo a css/)', () => {
  const source = read('ui.js');
  const bad = [...source.matchAll(/setProperty\('--[a-z-]+',\s*`url\(assets/g)];
  assert.equal(bad.length, 0, 'use new URL(..., document.baseURI) em custom properties com url()');
});

test('toda imagem da lista de pré-carregamento existe no disco', async () => {
  const { artUrls } = await import('../js/preload.js');
  const urls = artUrls();
  assert.ok(urls.length > 40, `${urls.length} imagens`);
  const missing = urls.filter((url) => !existsSync(new URL(`../${url}`, import.meta.url)));
  assert.deepEqual(missing, []);
});
