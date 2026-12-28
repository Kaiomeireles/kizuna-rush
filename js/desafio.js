// Modo Desafio: uma partida em Asakusa com regras que trocam toda segunda-feira.
// O desafio da semana sai da data (semana ISO), então é o mesmo para todo mundo, sem servidor.
// As regras são multiplicadores que o Game aplica (veja `challengeMods`); valem só na partida de desafio.

/** Moedas extras na primeira vitória de cada desafio (uma vez por semana). */
export const CHALLENGE_WIN_BONUS = 200;

/** Mapa do desafio: sempre Asakusa, para que todo mundo jogue igual. */
export const CHALLENGE_MAP = 'asakusa';

// Cada regra tem um texto curto e os números que o Game usa. Toda semana paga mais moedas,
// porque toda regra deixa a partida mais difícil de algum jeito.
export const CHALLENGES = [
  {
    id: 'lua-cheia',
    name: 'Lua Cheia',
    kanji: '満月',
    rules: ['Yokais 25% mais rápidos', 'Moedas +50%'],
    mods: { enemySpeed: 1.25, coins: 1.5 },
  },
  {
    id: 'jejum',
    name: 'Jejum do Templo',
    kanji: '断食',
    rules: ['Onigiri e regeneração não curam', 'Herói com +30% de vida', 'Moedas +60%'],
    mods: { heal: 0, maxHp: 1.3, coins: 1.6 },
  },
  {
    id: 'mar-de-almas',
    name: 'Mar de Almas',
    kanji: '魂の海',
    rules: ['Yokais chegam 35% mais rápido', 'Yokais com 25% menos vida', 'Moedas +50%'],
    mods: { spawn: 0.65, enemyHp: 0.75, coins: 1.5 },
  },
  {
    id: 'vidro',
    name: 'Lâmina de Vidro',
    kanji: '硝子',
    rules: ['Herói com metade da vida', 'Dano do herói +35%', 'Moedas +60%'],
    mods: { maxHp: 0.5, damage: 1.35, coins: 1.6 },
  },
  {
    id: 'gigantes',
    name: 'Noite dos Gigantes',
    kanji: '巨人',
    rules: ['Yokais com 60% mais vida', 'Yokais 15% mais lentos', 'Experiência +25%', 'Moedas +50%'],
    mods: { enemyHp: 1.6, enemySpeed: 0.85, xp: 1.25, coins: 1.5 },
  },
  {
    id: 'furia',
    name: 'Fúria dos Oni',
    kanji: '鬼の怒り',
    rules: ['Yokais causam 50% mais dano', 'Herói 15% mais rápido', 'Moedas +50%'],
    mods: { enemyDamage: 1.5, speed: 1.15, coins: 1.5 },
  },
];

const NEUTRAL = { enemyHp: 1, enemySpeed: 1, enemyDamage: 1, spawn: 1, heal: 1, maxHp: 1, damage: 1, speed: 1, xp: 1, coins: 1 };

/** Os multiplicadores completos de um desafio (1 onde a regra não mexe); sem desafio, tudo 1. */
export function challengeMods(challenge) {
  return { ...NEUTRAL, ...(challenge?.mods ?? {}) };
}

/**
 * Semana ISO da data local do aparelho, como "2026-W53". A semana começa na segunda-feira,
 * então o desafio troca na virada de domingo para segunda, à meia-noite.
 */
export function weekKey(date = new Date()) {
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const weekday = day.getUTCDay() || 7; // segunda = 1 ... domingo = 7
  day.setUTCDate(day.getUTCDate() + 4 - weekday); // quinta-feira da mesma semana decide o ano
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day - yearStart) / 86400000 + 1) / 7);
  return `${day.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Desafio da semana: gira a lista em ordem, uma posição por semana, sem repetir seguido. */
export function challengeOfWeek(date = new Date(), list = CHALLENGES) {
  const key = weekKey(date);
  const [year, week] = key.split('-W').map(Number);
  // Conta semanas desde uma segunda-feira fixa, para a ordem seguir de um ano para o outro.
  const monday = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() || 7) - 1));
  const weeks = Math.round((monday - Date.UTC(2026, 0, 5)) / (7 * 86400000)); // 5/1/2026 foi segunda
  const index = ((weeks % list.length) + list.length) % list.length;
  return { ...list[index], week: key, year, weekNumber: week };
}

/** Resultado do desafio desta semana no save, zerado quando a semana muda. */
export function challengeRecord(save, date = new Date()) {
  const week = weekKey(date);
  if (save.challenge?.week !== week) save.challenge = { week, runs: 0, best: 0, won: false };
  return save.challenge;
}

/**
 * Guarda uma partida de desafio e devolve as moedas de bônus (só na primeira vitória da semana).
 * Mexe só em `save.challenge`; quem chama soma o bônus às moedas.
 */
export function applyChallengeRun(save, result, date = new Date()) {
  const record = challengeRecord(save, date);
  record.runs += 1;
  record.best = Math.max(record.best, Math.floor(result.time));
  if (result.victory && !record.won) {
    record.won = true;
    return CHALLENGE_WIN_BONUS;
  }
  return 0;
}
