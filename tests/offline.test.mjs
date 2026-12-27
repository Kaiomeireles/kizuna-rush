// O service worker guarda o que o jogo precisa para abrir sem internet. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const sw = readFileSync(new URL('sw.js', root), 'utf8');
const shell = [...sw.match(/const SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('o service worker é um script comum (sem import/export, que ele não aceita)', () => {
  assert.doesNotMatch(sw, /^\s*(?:import|export)\s/m);
});

test('todo arquivo da lista existe', () => {
  for (const path of shell) {
    if (path === './') continue;
    assert.ok(existsSync(new URL(path, root)), `${path} não existe`);
  }
});

test('todo código do jogo está na lista', () => {
  const js = [
    ...readdirSync(new URL('js/', root))
      .filter((f) => f.endsWith('.js'))
      .map((f) => `js/${f}`),
    ...readdirSync(new URL('js/data/', root))
      .filter((f) => f.endsWith('.js'))
      .map((f) => `js/data/${f}`),
  ];
  for (const file of js) assert.ok(shell.includes(file), `${file} falta em SHELL no sw.js`);
  for (const file of ['./', 'index.html', 'css/style.css', 'manifest.webmanifest']) assert.ok(shell.includes(file), file);
});

test('o ranking mundial (outro domínio) não passa pelo cache', () => {
  assert.match(sw, /url\.origin !== self\.location\.origin\) return/);
});

test('o jogo registra o service worker', () => {
  const main = readFileSync(new URL('js/main.js', root), 'utf8');
  assert.match(main, /serviceWorker\.register\('sw\.js'\)/);
});

test('o código sempre confere com o servidor, para não misturar arquivo novo com velho', () => {
  assert.match(sw, /cache: 'no-cache'/);
});
