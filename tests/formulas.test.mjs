// Testes das fórmulas do jogo. Rode com: npm test
// Usam só o node:test, que já vem com o Node 18 ou mais novo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { xpToNextLevel, metaUpgradeCost, META_UPGRADES, HEROES, RUN } from '../js/config.js';
import { scoreFor, weekId } from '../js/leaderboard.js';

const schema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');

test('XP para subir de nível bate com a tabela de docs/PROGRESSAO.md', () => {
  const tabela = { 1: 5, 2: 11, 5: 50, 10: 189, 20: 789 };
  for (const [nivel, xp] of Object.entries(tabela)) {
    assert.equal(xpToNextLevel(Number(nivel)), xp, `nível ${nivel}`);
  }
});

test('cada nível pede mais XP que o anterior', () => {
  for (let nivel = 1; nivel < 100; nivel++) {
    assert.ok(xpToNextLevel(nivel + 1) > xpToNextLevel(nivel), `nível ${nivel}`);
  }
});

test('treinos do Dojo custam o preço base no nível 0 e encarecem a cada nível', () => {
  for (const upgrade of META_UPGRADES) {
    assert.equal(metaUpgradeCost(upgrade, 0), upgrade.baseCost, upgrade.id);
    for (let nivel = 0; nivel < upgrade.maxLevel - 1; nivel++) {
      assert.ok(metaUpgradeCost(upgrade, nivel + 1) > metaUpgradeCost(upgrade, nivel), `${upgrade.id} nível ${nivel}`);
    }
  }
});

test('pontuação: tempo × 10 + abates + nível × 50 + 2000 na vitória', () => {
  assert.equal(scoreFor({ time: 120, kills: 173, level: 7, victory: false }), 1723);
  assert.equal(scoreFor({ time: 600, kills: 900, level: 40, victory: true }), 6000 + 900 + 2000 + 2000);
  assert.equal(scoreFor({ time: 59.9, kills: 0, level: 1, victory: false }), 590 + 50, 'segundos quebrados são cortados');
});

test('a fórmula de pontuação do jogo é a mesma que o banco confere', () => {
  assert.match(schema, /score = seconds \* 10 \+ kills \+ level \* 50 \+ case when victory then 2000 else 0 end/);
});

test('o banco aceita uma partida vencida no tempo do jogo', () => {
  const [, max] = schema.match(/seconds\s+integer not null check \(seconds between 0 and (\d+)\)/);
  const [, minVictory] = schema.match(/not victory or seconds >= (\d+)/);
  assert.ok(RUN.duration <= Number(max), 'duração da partida cabe no limite do banco');
  assert.ok(RUN.duration >= Number(minVictory), 'vitória acontece depois do mínimo do banco');
});

test('o banco conhece todos os heróis do jogo', () => {
  const [, lista] = schema.match(/hero_id in \(([^)]+)\)/);
  const noBanco = lista
    .match(/'([^']+)'/g)
    .map((id) => id.slice(1, -1))
    .sort();
  assert.deepEqual(noBanco, HEROES.map((h) => h.id).sort());
});

test('semana do ranking segue a semana ISO em UTC', () => {
  assert.equal(weekId(new Date('2026-12-11T12:00:00Z')), '2026-W50');
  assert.equal(weekId(new Date('2026-12-14T02:30:00Z')), '2026-W51', 'domingo 23:30 em Brasília já é segunda em UTC');
  assert.equal(weekId(new Date('2027-01-01T12:00:00Z')), '2026-W53');
  assert.equal(weekId(new Date('2027-01-04T12:00:00Z')), '2027-W01');
});

test('crítico é raro e dobra o dano', () => {
  assert.ok(RUN.critChance > 0 && RUN.critChance <= 0.1);
  assert.equal(RUN.critMultiplier, 2);
});
