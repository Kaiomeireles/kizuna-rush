// Conquistas: 20 objetivos que ficam para sempre, cada um com moedas de recompensa.
// Algumas valem dentro de uma partida (conferidas enquanto se joga, com aviso na tela);
// outras somam a vida inteira do jogador (abates, horas jogadas, vitórias com cada herói).

import { EVOLUTIONS, HEROES } from './config.js';

/**
 * `check(ctx)` recebe:
 * - `run`: a partida (abates, tempo, nível, chefes, evoluções, baús, especiais, dano levado, vitória...);
 * - `totals`: as somas da vida inteira, já contando a partida em andamento;
 * - `save`: o progresso guardado (vitórias por mapa e herói, evoluções descobertas, Ameaça vencida).
 */
export const ACHIEVEMENTS = [
  // Dentro de uma partida
  { id: 'primeiros-cem', name: 'Primeiros Cem', text: 'Derrote 100 yokais numa partida', reward: 25, check: ({ run }) => run.kills >= 100 },
  { id: 'ceifador', name: 'Ceifador', text: 'Derrote 1.000 yokais numa partida', reward: 60, check: ({ run }) => run.kills >= 1000 },
  {
    id: 'mar-de-almas',
    name: 'Mar de Almas',
    text: 'Derrote 3.000 yokais numa partida',
    reward: 150,
    check: ({ run }) => run.kills >= 3000,
  },
  { id: 'cinco-minutos', name: 'Meio Caminho', text: 'Sobreviva 5 minutos numa partida', reward: 40, check: ({ run }) => run.time >= 300 },
  { id: 'amanhecer', name: 'Amanhecer', text: 'Vença uma partida', reward: 100, check: ({ run }) => !!run.victory },
  { id: 'nivel-20', name: 'Aluno Exemplar', text: 'Chegue ao nível 20 numa partida', reward: 60, check: ({ run }) => run.level >= 20 },
  { id: 'ossos', name: 'Quebra-Ossos', text: 'Derrote um Gashadokuro', reward: 50, check: ({ run }) => run.bosses >= 1 },
  {
    id: 'quatro-chefes',
    name: 'Quatro Vezes Ossos',
    text: 'Derrote os quatro Gashadokuro numa partida',
    reward: 200,
    check: ({ run }) => run.bosses >= 4,
  },
  { id: 'lenda', name: 'Lenda Desperta', text: 'Evolua uma arma', reward: 50, check: ({ run }) => run.evolutions >= 1 },
  {
    id: 'duas-lendas',
    name: 'Duas Lendas',
    text: 'Evolua duas armas na mesma partida',
    reward: 120,
    check: ({ run }) => run.evolutions >= 2,
  },
  { id: 'bau', name: 'Tesouro Dourado', text: 'Abra um baú dourado', reward: 40, check: ({ run }) => run.chestsOpened >= 1 },
  {
    id: 'kizuna',
    name: 'Laço Forte',
    text: 'Use o especial Kizuna 10 vezes numa partida',
    reward: 80,
    check: ({ run }) => run.specialsUsed >= 10,
  },
  {
    id: 'intocavel',
    name: 'Intocável',
    text: 'Chegue aos 3 minutos sem levar dano',
    reward: 120,
    check: ({ run }) => run.time >= 180 && run.damageTaken === 0,
  },
  // A vida inteira
  {
    id: 'mil-almas',
    name: 'Dez Mil Almas',
    text: 'Derrote 10.000 yokais no total',
    reward: 100,
    check: ({ totals }) => totals.kills >= 10000,
  },
  { id: 'maratona', name: 'Maratona', text: 'Jogue 1 hora no total', reward: 100, check: ({ totals }) => totals.seconds >= 3600 },
  { id: 'veterano', name: 'Veterano da Academia', text: 'Jogue 50 partidas', reward: 150, check: ({ totals }) => totals.runs >= 50 },
  {
    id: 'tres-herois',
    name: 'Trio do Kizuna',
    text: 'Vença com os três heróis',
    reward: 250,
    check: ({ save }) => HEROES.every((hero) => save.heroWins?.[hero.id]),
  },
  {
    id: 'mil-torii',
    name: 'Mil Torii',
    text: 'Vença no Caminho dos Mil Torii, em Kyoto',
    reward: 200,
    check: ({ save }) => !!save.wins?.kyoto,
  },
  {
    id: 'tormenta',
    name: 'Olho da Tormenta',
    text: 'Vença na Ameaça 3 ou acima',
    reward: 300,
    check: ({ save }) => (save.threatCleared ?? -1) >= 3,
  },
  {
    id: 'colecionador',
    name: 'Arsenal Lendário',
    text: 'Descubra todas as evoluções de arma',
    reward: 300,
    check: ({ save }) => EVOLUTIONS.every((evolution) => save.evolutions?.[evolution.into]),
  },
];

export const achievementById = (id) => ACHIEVEMENTS.find((achievement) => achievement.id === id);

/** A partida como as conquistas enxergam, a partir do jogo em andamento. */
export function runSnapshot(game, { victory = false } = {}) {
  return {
    kills: game.kills,
    time: game.time,
    level: game.level,
    bosses: game.bossesDefeated,
    evolutions: game.evolutions.length,
    chestsOpened: game.chestsOpened,
    specialsUsed: game.specialsUsed,
    damageTaken: game.damageTaken,
    victory,
  };
}

/** A partida como as conquistas enxergam, a partir do resultado do fim de jogo. */
export function runFromResult(result) {
  return {
    kills: result.kills ?? 0,
    time: result.time ?? 0,
    level: result.level ?? 1,
    bosses: result.bosses ?? 0,
    evolutions: (result.evolutions ?? []).length,
    chestsOpened: result.chestsOpened ?? 0,
    specialsUsed: result.specialsUsed ?? 0,
    damageTaken: result.damageTaken ?? 0,
    victory: !!result.victory,
  };
}

/**
 * Somas da vida inteira. Durante a partida (`live`), o save ainda não tem a partida somada,
 * então ela entra aqui; no fim de jogo, o save já foi atualizado e entra como está.
 */
export function lifetimeTotals(save, run, live) {
  const totals = save.totals ?? { kills: 0, seconds: 0 };
  return {
    kills: totals.kills + (live ? run.kills : 0),
    seconds: totals.seconds + (live ? Math.floor(run.time) : 0),
    runs: save.runs ?? 0,
  };
}

/** Confere as conquistas que faltam; as novas entram no save com a data e pagam as moedas. */
export function checkAchievements(save, run, { live = false, now = new Date() } = {}) {
  save.achievements ??= {};
  const ctx = { run, totals: lifetimeTotals(save, run, live), save };
  const unlocked = [];
  for (const achievement of ACHIEVEMENTS) {
    if (save.achievements[achievement.id]) continue;
    if (!achievement.check(ctx)) continue;
    save.achievements[achievement.id] = now.toISOString();
    save.coins = (save.coins ?? 0) + achievement.reward;
    unlocked.push(achievement);
  }
  return unlocked;
}

/** Linhas para a tela de conquistas: as feitas primeiro, na ordem em que saíram. */
export function achievementRows(save) {
  const done = save.achievements ?? {};
  return ACHIEVEMENTS.map((achievement, index) => ({ ...achievement, date: done[achievement.id] ?? null, index })).sort((a, b) => {
    if (!!a.date !== !!b.date) return a.date ? -1 : 1;
    if (a.date && b.date && a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.index - b.index;
  });
}
