// Estatísticas de cada partida, guardadas no aparelho.
// São a base das notas de balanceamento: mostram quais heróis, armas e
// passivas vencem mais, para saber o que precisa de buff ou de nerf.

const STATS_KEY = 'kizuna-rush:stats:v1';
const MAX_RUNS = 200; // guarda só as partidas mais recentes

export function loadRuns() {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY)) ?? [];
  } catch {
    return [];
  }
}

/** Registra o resultado de uma partida (chamado no fim de jogo). */
export function recordRun(result) {
  const run = {
    heroId: result.heroId,
    mapId: result.mapId,
    weapons: result.weapons,
    passives: result.passives,
    time: Math.floor(result.time),
    kills: result.kills,
    level: result.level,
    victory: result.victory,
    version: '0.2.5',
    date: new Date().toISOString(),
  };
  const runs = [...loadRuns(), run].slice(-MAX_RUNS);
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(runs));
  } catch {
    // Sem espaço: o jogo continua, só não registra.
  }
}

/**
 * Estatísticas totais montadas a partir do histórico de partidas.
 * Usado uma vez, para quem já jogava antes de o jogo somar os totais no save.
 * O histórico não guarda chefes derrotados, então eles começam em zero.
 */
export function totalsFromRuns(runs = loadRuns()) {
  return {
    kills: runs.reduce((sum, run) => sum + (run.kills ?? 0), 0),
    seconds: runs.reduce((sum, run) => sum + (run.time ?? 0), 0),
    wins: runs.filter((run) => run.victory).length,
    bosses: 0,
  };
}

/**
 * Resumo para balanceamento: para cada herói, arma e passiva,
 * em quantas partidas apareceu, taxa de vitória e tempo médio.
 */
export function summarize(runs = loadRuns()) {
  const groups = { heroes: {}, weapons: {}, passives: {} };
  const add = (group, id, run) => {
    const entry = (group[id] ??= { runs: 0, wins: 0, totalTime: 0 });
    entry.runs++;
    entry.totalTime += run.time;
    if (run.victory) entry.wins++;
  };

  for (const run of runs) {
    add(groups.heroes, run.heroId, run);
    for (const weapon of run.weapons ?? []) add(groups.weapons, weapon.id, run);
    for (const id of Object.keys(run.passives ?? {})) add(groups.passives, id, run);
  }

  const finish = (group) =>
    Object.fromEntries(
      Object.entries(group).map(([id, e]) => [
        id,
        { runs: e.runs, winRate: e.wins / e.runs, averageTime: Math.round(e.totalTime / e.runs) },
      ]),
    );
  return { totalRuns: runs.length, heroes: finish(groups.heroes), weapons: finish(groups.weapons), passives: finish(groups.passives) };
}

// Atalho para quem quiser ver os números: digite kizunaStats() no console.
if (typeof window !== 'undefined') window.kizunaStats = () => summarize();
