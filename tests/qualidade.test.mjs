// Testes do ajuste automático de qualidade. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY_LEVELS, QUALITY_RULES, QualityGovernor } from '../js/qualidade.js';

/** Alimenta o governador com `seconds` de quadros de `frame` segundos e devolve as mudanças que ele pediu. */
function run(gov, frame, seconds) {
  const changes = [];
  for (let t = 0; t < seconds; t += frame) {
    const level = gov.sample(frame);
    if (level) changes.push(level.id);
  }
  return changes;
}

test('aparelho a 60 quadros fica na qualidade alta', () => {
  const gov = new QualityGovernor();
  assert.deepEqual(run(gov, 1 / 60, 30), []);
  assert.equal(gov.current.id, 'alta');
});

test('aparelho a 30 quadros desce um nível por vez até o mais leve', () => {
  const gov = new QualityGovernor();
  assert.deepEqual(run(gov, 1 / 30, QUALITY_RULES.downAfter + 1), ['media']);
  assert.deepEqual(run(gov, 1 / 30, 10), ['baixa']);
  assert.deepEqual(run(gov, 1 / 30, 10), [], 'não passa do mais leve');
});

test('um tranco só (aba em segundo plano) não derruba a qualidade', () => {
  const gov = new QualityGovernor();
  run(gov, 1 / 60, 2);
  assert.equal(gov.sample(3), null);
  assert.deepEqual(run(gov, 1 / 60, 5), []);
  assert.equal(gov.current.id, 'alta');
});

test('com folga volta a subir, e um nível que já pesou espera mais na segunda vez', () => {
  const gov = new QualityGovernor();
  run(gov, 1 / 30, 3); // cai para média
  assert.equal(gov.current.id, 'media');
  assert.deepEqual(run(gov, 1 / 60, QUALITY_RULES.upAfter - 1), []);
  assert.deepEqual(run(gov, 1 / 60, 2), ['alta']);
  run(gov, 1 / 30, 3); // a alta pesou de novo
  assert.equal(gov.current.id, 'media');
  assert.deepEqual(run(gov, 1 / 60, QUALITY_RULES.upAfter + 1), [], 'agora espera o dobro');
  assert.deepEqual(run(gov, 1 / 60, QUALITY_RULES.upAfter + 1), ['alta']);
});

test('os níveis só ficam mais leves: menos pixels e menos partículas', () => {
  for (let i = 1; i < QUALITY_LEVELS.length; i++) {
    assert.ok(QUALITY_LEVELS[i].dpr < QUALITY_LEVELS[i - 1].dpr);
    assert.ok(QUALITY_LEVELS[i].particles < QUALITY_LEVELS[i - 1].particles);
    assert.ok(QUALITY_LEVELS[i].particles > 0, 'o fundo nunca some de todo');
  }
});
