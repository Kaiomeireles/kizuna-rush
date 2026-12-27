import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NEWS, markNewsSeen, newsDate, unseenNews } from '../js/novidades.js';

test('novidades ficam da mais nova para a mais antiga, com datas válidas e sem repetir', () => {
  const ids = NEWS.map((entry) => entry.id);
  assert.deepEqual([...ids].sort().reverse(), ids);
  assert.equal(new Set(ids).size, ids.length);
  for (const entry of NEWS) {
    assert.match(entry.id, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(entry.title.length > 0 && entry.items.length > 0, entry.id);
  }
});

test('quem nunca abriu vê todas como novas; depois de abrir, nenhuma', () => {
  const save = { newsSeen: '' };
  assert.equal(unseenNews(save), NEWS.length);
  markNewsSeen(save);
  assert.equal(save.newsSeen, NEWS[0].id);
  assert.equal(unseenNews(save), 0);
});

test('só conta as atualizações depois da última vista', () => {
  const news = [{ id: '2026-12-27' }, { id: '2026-12-26' }, { id: '2026-12-20' }];
  assert.equal(unseenNews({ newsSeen: '2026-12-20' }, news), 2);
  assert.equal(unseenNews({}, news), 3);
});

test('data por extenso sem depender do fuso', () => {
  assert.equal(newsDate('2026-12-27'), '27 de dezembro de 2026');
  assert.equal(newsDate('2027-01-05'), '5 de janeiro de 2027');
});

test('a tela de Novidades existe, tem título e está na lista do service worker', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="screen-news"[\s\S]*?<h2>Novidades<\/h2>/);
  assert.match(html, /id="btn-news"/);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /'js\/novidades\.js'/);
});
