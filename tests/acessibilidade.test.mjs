import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextTabIndex } from '../js/utils.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('setas andam entre as abas e dão a volta', () => {
  assert.equal(nextTabIndex(0, 3, 'ArrowRight'), 1);
  assert.equal(nextTabIndex(2, 3, 'ArrowRight'), 0);
  assert.equal(nextTabIndex(0, 3, 'ArrowLeft'), 2);
  assert.equal(nextTabIndex(1, 3, 'Home'), 0);
  assert.equal(nextTabIndex(0, 3, 'End'), 2);
});

test('outras teclas não mexem nas abas', () => {
  assert.equal(nextTabIndex(0, 3, 'Enter'), -1);
  assert.equal(nextTabIndex(0, 0, 'ArrowRight'), -1);
});

test('subir de nível, pausa e fim de jogo são diálogos com título', () => {
  for (const [screen, title] of [
    ['levelup', 'levelup-title'],
    ['pause', 'pause-title'],
    ['gameover', 'gameover-title'],
  ]) {
    const tag = html.match(new RegExp(`<section id="screen-${screen}"[^>]*>`))[0];
    assert.match(tag, /role="dialog"/);
    assert.match(tag, /aria-modal="true"/);
    assert.match(tag, new RegExp(`aria-labelledby="${title}"`));
    assert.match(html, new RegExp(`id="${title}"`));
  }
});
