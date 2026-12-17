// Manifesto do app: o que o celular usa para pôr o Kizuna Rush na tela inicial.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8'));

/** Largura e altura de um PNG, lidas do cabeçalho (IHDR). */
const pngSize = (path) => {
  const data = readFileSync(new URL(path, root));
  assert.equal(data.toString('ascii', 1, 4), 'PNG', `${path} é PNG`);
  return `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`;
};

test('o manifesto tem nome, cores e abre na raiz do site', () => {
  assert.equal(manifest.short_name, 'Kizuna Rush');
  assert.equal(manifest.start_url, './');
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
});

test('cada ícone existe e tem o tamanho que o manifesto diz', () => {
  const sizes = manifest.icons.map((icon) => icon.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
  for (const icon of manifest.icons) assert.equal(pngSize(icon.src), icon.sizes, icon.src);
});

test('o index.html liga o manifesto e o ícone do iPhone', () => {
  const html = readFileSync(new URL('index.html', root), 'utf8');
  assert.match(html, /<link rel="manifest" href="manifest.webmanifest"/);
  assert.match(html, /<link rel="apple-touch-icon" href="([^"]+)"/);
  assert.equal(pngSize(html.match(/<link rel="apple-touch-icon" href="([^"]+)"/)[1]), '180x180');
});
