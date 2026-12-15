import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apelidoLimpo, normalizar, temPalavrao } from '../js/nomes.js';

test('pega palavrão puro, com acento, maiúsculas e letras trocadas por números', () => {
  for (const ruim of ['merda', 'MERDA', 'm3rd4', 'p.u.t.a', 'c a r a l h o', 'caralhooooo', 'F U C K', 'sh1t', 'otário', 'desgraça']) {
    assert.ok(temPalavrao(ruim), ruim);
  }
});

test('não bloqueia nomes comuns nem palavras que só parecem', () => {
  for (const bom of ['Kaio', 'Akari', 'Yumi 2026', 'Samurai', 'Computador', 'Hello', 'Mestre Yoda', 'Ana Paula', 'Daichi']) {
    assert.equal(temPalavrao(bom), false, bom);
  }
});

test('apelidoLimpo corta em 16, tira espaços e troca nome impróprio por Anônimo', () => {
  assert.equal(apelidoLimpo('  Kaio   Meireles  '), 'Kaio Meireles');
  assert.equal(apelidoLimpo('um nome bem comprido demais'), 'um nome bem comp');
  assert.equal(apelidoLimpo('m3rd4'), 'Anônimo');
  assert.equal(apelidoLimpo(''), 'Anônimo');
  assert.equal(apelidoLimpo(null), 'Anônimo');
});

test('normalizar desfaz acento e números', () => {
  assert.equal(normalizar('Ção 4m0r'), 'caoamor');
});
