// Testes das regras de conquista. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { ACHIEVEMENTS, achievementById, achievementRows, checkAchievements, lifetimeTotals, runFromResult, runSnapshot } =
  await import('../js/conquistas.js');
const { EVOLUTIONS, HEROES } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const save = (extra = {}) => ({
  coins: 0,
  runs: 0,
  totals: { kills: 0, seconds: 0, wins: 0, bosses: 0 },
  wins: {},
  heroWins: {},
  evolutions: {},
  threatCleared: -1,
  achievements: {},
  ...extra,
});
const run = (extra = {}) => ({
  kills: 0,
  time: 0,
  level: 1,
  bosses: 0,
  evolutions: 0,
  chestsOpened: 0,
  specialsUsed: 0,
  damageTaken: 5,
  victory: false,
  ...extra,
});
const ids = (list) => list.map((a) => a.id).sort();

test('são 20 conquistas, com id único, nome, texto e moedas', () => {
  assert.equal(ACHIEVEMENTS.length, 20);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 20);
  for (const a of ACHIEVEMENTS) {
    assert.ok(a.name && a.text, a.id);
    assert.ok(a.reward > 0 && Number.isInteger(a.reward), a.id);
  }
});

test('uma partida qualquer não abre nada', () => {
  assert.deepEqual(checkAchievements(save(), run()), []);
});

test('conquistas da partida conferem abates, tempo, nível, chefes e evoluções', () => {
  const s = save();
  const feitas = checkAchievements(s, run({ kills: 1200, time: 320, level: 21, bosses: 1, evolutions: 2 }));
  assert.deepEqual(ids(feitas), ['ceifador', 'cinco-minutos', 'duas-lendas', 'lenda', 'nivel-20', 'ossos', 'primeiros-cem']);
  assert.equal(
    s.coins,
    feitas.reduce((sum, a) => sum + a.reward, 0),
  );
});

test('cada conquista sai uma vez só e paga uma vez só', () => {
  const s = save();
  checkAchievements(s, run({ kills: 150 }));
  const moedas = s.coins;
  assert.deepEqual(checkAchievements(s, run({ kills: 150 })), []);
  assert.equal(s.coins, moedas);
  assert.ok(s.achievements['primeiros-cem']);
});

test('Intocável pede 3 minutos sem dano nenhum', () => {
  assert.equal(achievementById('intocavel').check({ run: run({ time: 200, damageTaken: 0 }) }), true);
  assert.equal(achievementById('intocavel').check({ run: run({ time: 200, damageTaken: 1 }) }), false);
  assert.equal(achievementById('intocavel').check({ run: run({ time: 170, damageTaken: 0 }) }), false);
});

test('durante a partida, as somas da vida inteira já contam a partida em andamento', () => {
  const s = save({ totals: { kills: 9900, seconds: 3500, wins: 0, bosses: 0 }, runs: 49 });
  assert.deepEqual(lifetimeTotals(s, run({ kills: 100, time: 120 }), true), { kills: 10000, seconds: 3620, runs: 49 });
  assert.deepEqual(lifetimeTotals(s, run({ kills: 100, time: 120 }), false), { kills: 9900, seconds: 3500, runs: 49 });
  const feitas = checkAchievements(s, run({ kills: 100, time: 120 }), { live: true });
  assert.deepEqual(ids(feitas), ['maratona', 'mil-almas', 'primeiros-cem']);
});

test('conquistas da vida inteira usam o save: heróis, Kyoto, Ameaça e evoluções', () => {
  const heroWins = Object.fromEntries(HEROES.map((h) => [h.id, true]));
  const evolutions = Object.fromEntries(EVOLUTIONS.map((e) => [e.into, true]));
  const s = save({ heroWins, evolutions, wins: { kyoto: true }, threatCleared: 3, runs: 50 });
  assert.deepEqual(ids(checkAchievements(s, run())), ['colecionador', 'mil-torii', 'tormenta', 'tres-herois', 'veterano']);
  const faltaUm = save({ heroWins: { akari: true, daichi: true } });
  assert.equal(achievementById('tres-herois').check({ save: faltaUm }), false);
});

test('o resultado do fim de jogo e o jogo em andamento viram a mesma partida', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.kills = 42;
  game.time = 61;
  game.evolutions = ['fuma'];
  game.chestsOpened = 1;
  game.specialsUsed = 2;
  const vivo = runSnapshot(game);
  assert.equal(vivo.kills, 42);
  assert.equal(vivo.evolutions, 1);
  assert.equal(vivo.damageTaken, 0, 'começa sem dano');
  const fim = runFromResult({
    kills: 42,
    time: 61,
    level: 1,
    bosses: 0,
    evolutions: ['fuma'],
    chestsOpened: 1,
    specialsUsed: 2,
    damageTaken: 0,
    victory: true,
  });
  assert.deepEqual({ ...vivo, victory: true }, fim);
});

test('o dano levado entra na conta da partida', () => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} });
  game.damagePlayer(10);
  assert.ok(game.damageTaken > 0);
});

test('a tela mostra as feitas primeiro, na ordem em que saíram', () => {
  const s = save({ achievements: { ossos: '2026-12-21T10:00:00.000Z', 'primeiros-cem': '2026-12-20T10:00:00.000Z' } });
  const rows = achievementRows(s);
  assert.deepEqual(
    rows.slice(0, 3).map((r) => r.id),
    ['primeiros-cem', 'ossos', 'ceifador'],
  );
  assert.equal(rows.filter((r) => r.date).length, 2);
});
