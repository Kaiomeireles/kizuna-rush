// Modo Desafio: regras da semana, iguais para todo mundo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { HEROES, MAPS } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { CHALLENGES, CHALLENGE_WIN_BONUS, applyChallengeRun, challengeMods, challengeOfWeek, challengeRecord, weekKey } =
  await import('../js/desafio.js');

const local = (iso) => new Date(`${iso}T12:00:00`);
const newGame = (challenge = null, save = { upgrades: {} }) => {
  const game = new Game(HEROES[0], save, { onLevelUp() {}, onGameOver() {} }, MAPS[0], { challenge });
  game.view = { width: 960, height: 540 };
  return game;
};
const byId = (id) => CHALLENGES.find((c) => c.id === id);

test('semana ISO: troca na segunda e atravessa o ano certo', () => {
  assert.equal(weekKey(local('2026-12-27')), '2026-W52'); // domingo
  assert.equal(weekKey(local('2026-12-28')), '2026-W53'); // segunda
  assert.equal(weekKey(local('2027-01-03')), '2026-W53'); // domingo seguinte, ainda a mesma semana
  assert.equal(weekKey(local('2027-01-04')), '2027-W01');
});

test('o desafio é o mesmo a semana toda e muda na semana seguinte', () => {
  const monday = challengeOfWeek(local('2026-12-28'));
  for (const day of ['2026-12-29', '2026-12-31', '2027-01-01', '2027-01-03']) assert.equal(challengeOfWeek(local(day)).id, monday.id);
  assert.notEqual(challengeOfWeek(local('2027-01-04')).id, monday.id);
  // Em seis semanas seguidas aparecem os seis desafios.
  const ids = new Set();
  for (let week = 0; week < CHALLENGES.length; week++) ids.add(challengeOfWeek(new Date(2027, 0, 4 + week * 7, 12)).id);
  assert.equal(ids.size, CHALLENGES.length);
});

test('todo desafio tem texto, kanji e pelo menos uma regra conhecida que paga mais moedas', () => {
  const known = Object.keys(challengeMods(null));
  for (const challenge of CHALLENGES) {
    assert.ok(challenge.name && challenge.kanji && challenge.rules.length >= 2, challenge.id);
    for (const key of Object.keys(challenge.mods)) assert.ok(known.includes(key), `${challenge.id}: regra ${key} desconhecida`);
    assert.ok(challenge.mods.coins > 1, `${challenge.id} paga mais moedas`);
  }
});

test('sem desafio a partida não muda', () => {
  const plain = newGame();
  assert.deepEqual(plain.mods, challengeMods(null));
  assert.equal(plain.player.stats.maxHp, HEROES[0].stats.maxHp);
});

test('as regras chegam aos números da partida', () => {
  const glass = newGame(byId('vidro'));
  assert.equal(glass.player.stats.maxHp, Math.round(HEROES[0].stats.maxHp * 0.5));
  assert.ok(Math.abs(glass.player.stats.damage - HEROES[0].stats.damage * 1.35) < 1e-9);
  assert.equal(glass.player.stats.coinMultiplier, 1.6);

  const giants = newGame(byId('gigantes'));
  const normal = newGame();
  giants.spawnEnemy('kappa', { x: 300, y: 0 });
  normal.spawnEnemy('kappa', { x: 300, y: 0 });
  assert.ok(Math.abs(giants.enemies[0].maxHp / normal.enemies[0].maxHp - 1.4) < 1e-9);

  const fury = newGame(byId('furia'));
  fury.damagePlayer(10);
  assert.equal(fury.player.stats.maxHp - fury.player.hp, 15);
});

test('Jejum do Templo: yokais não soltam onigiri e a regeneração não cura', () => {
  const game = newGame(byId('jejum'));
  game.player.hp = 10;
  game.player.stats.regen = 50;
  game.update(0.1, { direction: { x: 0, y: 0 } });
  assert.ok(game.player.hp <= 10, 'não regenerou');
  for (let i = 0; i < 200; i++) {
    game.spawnEnemy('kappa', { x: 400, y: 0 });
    const enemy = game.enemies.at(-1);
    game.killEnemy?.(enemy);
  }
  assert.equal(game.pickups.filter((p) => p.kind === 'heal').length, 0);
});

test('o desafio ignora a Ameaça escolhida e o resultado diz qual desafio foi', () => {
  let result = null;
  const game = new Game(HEROES[0], { upgrades: {}, threat: 3 }, { onLevelUp() {}, onGameOver: (r) => (result = r) }, MAPS[0], {
    challenge: byId('lua-cheia'),
  });
  assert.equal(game.threat, 0);
  game.finish(false);
  assert.equal(result.challenge, 'lua-cheia');
});

test('recorde da semana e bônus só na primeira vitória', () => {
  const save = {};
  const day = local('2026-12-28');
  assert.equal(applyChallengeRun(save, { time: 200, victory: false }, day), 0);
  assert.equal(applyChallengeRun(save, { time: 600, victory: true }, day), CHALLENGE_WIN_BONUS);
  assert.equal(applyChallengeRun(save, { time: 600, victory: true }, day), 0);
  assert.deepEqual(save.challenge, { week: '2026-W53', runs: 3, best: 600, won: true });
  // Semana nova: tudo zera.
  assert.deepEqual(challengeRecord(save, local('2027-01-04')), { week: '2027-W01', runs: 0, best: 0, won: false });
});

test('o cartão do desafio está no menu e o arquivo no service worker', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="btn-challenge"/);
  assert.match(html, /id="hud-challenge"/, 'selo do desafio no HUD');
  assert.match(html, /id="pause-challenge"/, 'regras do desafio na pausa');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /'js\/desafio\.js'/);
});
