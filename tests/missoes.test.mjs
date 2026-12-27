// Testes das missões diárias. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MISSIONS,
  MISSIONS_PER_DAY,
  applyRunToMissions,
  dayKey,
  ensureDailyMissions,
  missionById,
  missionRows,
  missionsForDay,
  secondsToReset,
} from '../js/missoes.js';

const save = () => ({ coins: 0, missions: null });
const run = (extra = {}) => ({ kills: 0, time: 0, level: 1, bosses: 0, coinsEarned: 0, victory: false, evolutions: [], ...extra });
const hoje = new Date(2026, 11, 20, 15, 0, 0);
const comMissoes = (ids) => {
  const s = save();
  s.missions = { day: dayKey(hoje), ids, progress: {}, done: {} };
  return s;
};

test('três missões diferentes por dia, sempre as mesmas para a mesma data', () => {
  const ids = missionsForDay('2026-12-20');
  assert.equal(ids.length, MISSIONS_PER_DAY);
  assert.equal(new Set(ids).size, MISSIONS_PER_DAY);
  assert.deepEqual(missionsForDay('2026-12-20'), ids);
  for (const id of ids) assert.ok(missionById(id), id);
});

test('as missões mudam de um dia para o outro e todas aparecem ao longo do mês', () => {
  const vistas = new Set();
  let iguais = 0;
  for (let d = 1; d <= 31; d++) {
    const a = missionsForDay(`2026-12-${String(d).padStart(2, '0')}`);
    const b = missionsForDay(`2026-12-${String(d + 1).padStart(2, '0')}`);
    if (a.join() === b.join()) iguais++;
    a.forEach((id) => vistas.add(id));
  }
  assert.ok(iguais < 3, 'quase nunca repete o dia anterior');
  assert.equal(vistas.size, MISSIONS.length, 'toda missão sai no mês');
});

test('a virada é à meia-noite do aparelho e zera o progresso', () => {
  const s = save();
  ensureDailyMissions(s, hoje);
  s.missions.progress[s.missions.ids[0]] = 5;
  ensureDailyMissions(s, new Date(2026, 11, 20, 23, 59));
  assert.equal(s.missions.progress[s.missions.ids[0]], 5, 'mesmo dia mantém');
  ensureDailyMissions(s, new Date(2026, 11, 21, 0, 0, 1));
  assert.equal(s.missions.day, '2026-12-21');
  assert.deepEqual(s.missions.progress, {});
  assert.equal(secondsToReset(new Date(2026, 11, 20, 23, 0, 0)), 3600);
});

test('missão de soma junta as partidas do dia e paga uma vez só', () => {
  const s = comMissoes(['abates', 'partidas', 'vitoria']);
  assert.deepEqual(applyRunToMissions(s, run({ kills: 250 }), hoje), []);
  const feitas = applyRunToMissions(s, run({ kills: 200 }), hoje);
  assert.deepEqual(
    feitas.map((m) => m.id),
    ['abates'],
  );
  assert.equal(s.coins, missionById('abates').reward);
  applyRunToMissions(s, run({ kills: 999 }), hoje);
  assert.equal(s.coins, missionById('abates').reward + missionById('partidas').reward, 'abates não paga de novo; partidas fecha na 3ª');
  assert.equal(s.missions.progress.abates, 400, 'o progresso para na meta');
});

test('missão de recorde vale o melhor de uma partida só', () => {
  const s = comMissoes(['sobreviver', 'nivel', 'cacada']);
  applyRunToMissions(s, run({ time: 200, kills: 200 }), hoje);
  applyRunToMissions(s, run({ time: 200, kills: 200 }), hoje);
  assert.equal(s.missions.progress.sobreviver, 200, 'duas partidas de 200 s não somam 400');
  assert.equal(s.missions.done.cacada, undefined);
  const feitas = applyRunToMissions(s, run({ time: 301.7, level: 15 }), hoje);
  assert.deepEqual(feitas.map((m) => m.id).sort(), ['nivel', 'sobreviver']);
});

test('vitória, chefe e evolução contam pelo resultado da partida', () => {
  const s = comMissoes(['vitoria', 'chefe', 'evolucao']);
  const feitas = applyRunToMissions(s, run({ victory: true, bosses: 2, evolutions: ['fuma'] }), hoje);
  assert.equal(feitas.length, 3);
  assert.equal(s.coins, 60 + 40 + 40);
});

test('linhas da tela mostram progresso de 0 a 1 e o que já foi feito', () => {
  const s = comMissoes(['abates', 'chefe', 'moedas']);
  applyRunToMissions(s, run({ kills: 100, bosses: 1, coinsEarned: 60 }), hoje);
  const rows = missionRows(s, hoje);
  assert.deepEqual(
    rows.map((r) => [r.id, r.ratio, r.done]),
    [
      ['abates', 0.25, false],
      ['chefe', 1, true],
      ['moedas', 0.5, false],
    ],
  );
});

test('save antigo sem missões ganha as de hoje', () => {
  const s = { coins: 10 };
  const rows = missionRows(s, hoje);
  assert.equal(rows.length, 3);
  assert.equal(s.missions.day, '2026-12-20');
});
