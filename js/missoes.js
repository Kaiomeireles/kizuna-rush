// Missões diárias: três por dia, sorteadas pela data, que renovam à meia-noite do aparelho.
// O progresso soma as partidas do dia; ao completar uma missão as moedas entram na hora.

/**
 * `metric` diz o que conta, a partir do resultado da partida:
 * - soma (`sum: true`): vai juntando partida a partida (abates, minutos jogados...);
 * - recorde (`sum: false`): vale o melhor de uma partida só (sobreviver 5 minutos, chegar ao nível 15...).
 */
export const MISSIONS = [
  { id: 'abates', text: 'Derrote 400 yokais', metric: 'kills', sum: true, goal: 400, reward: 30 },
  { id: 'cacada', text: 'Derrote 250 yokais numa partida', metric: 'kills', sum: false, goal: 250, reward: 35 },
  { id: 'sobreviver', text: 'Sobreviva 5 minutos numa partida', metric: 'time', sum: false, goal: 300, reward: 35 },
  { id: 'treino', text: 'Jogue 15 minutos no total', metric: 'time', sum: true, goal: 900, reward: 30 },
  { id: 'partidas', text: 'Jogue 3 partidas', metric: 'runs', sum: true, goal: 3, reward: 20 },
  { id: 'nivel', text: 'Chegue ao nível 15 numa partida', metric: 'level', sum: false, goal: 15, reward: 30 },
  { id: 'chefe', text: 'Derrote um Gashadokuro', metric: 'bosses', sum: true, goal: 1, reward: 40 },
  { id: 'evolucao', text: 'Evolua uma arma', metric: 'evolutions', sum: true, goal: 1, reward: 40 },
  { id: 'moedas', text: 'Ganhe 120 moedas em partidas', metric: 'coinsEarned', sum: true, goal: 120, reward: 25 },
  { id: 'vitoria', text: 'Vença uma partida', metric: 'victory', sum: true, goal: 1, reward: 60 },
];

export const MISSIONS_PER_DAY = 3;

export const missionById = (id) => MISSIONS.find((mission) => mission.id === id);

/** Dia no relógio do aparelho, como 2026-12-20. A virada é à meia-noite local. */
export function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Sorteio fixo pela data: todo mundo tem as mesmas três missões no mesmo dia. */
export function missionsForDay(day) {
  let seed = 0;
  for (const char of day) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const pool = MISSIONS.map((mission) => mission.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, MISSIONS_PER_DAY);
}

/** Garante as missões de hoje no save; se o dia virou, sorteia de novo e zera o progresso. */
export function ensureDailyMissions(save, now = new Date()) {
  const day = dayKey(now);
  const current = save.missions;
  if (!current || current.day !== day || !Array.isArray(current.ids)) {
    save.missions = { day, ids: missionsForDay(day), progress: {}, done: {} };
  }
  return save.missions;
}

/** Quanto uma partida vale para a métrica. */
function runValue(metric, result) {
  if (metric === 'runs') return 1;
  if (metric === 'victory') return result.victory ? 1 : 0;
  if (metric === 'evolutions') return (result.evolutions ?? []).length;
  if (metric === 'time') return Math.floor(result.time ?? 0);
  return result[metric] ?? 0;
}

/**
 * Soma uma partida nas missões de hoje. Missões completadas pagam as moedas na hora.
 * Devolve as missões completadas nesta partida, para a tela de fim de jogo.
 */
export function applyRunToMissions(save, result, now = new Date()) {
  const state = ensureDailyMissions(save, now);
  const completed = [];
  for (const id of state.ids) {
    const mission = missionById(id);
    if (!mission || state.done[id]) continue;
    const value = runValue(mission.metric, result);
    const before = state.progress[id] ?? 0;
    state.progress[id] = mission.sum ? before + value : Math.max(before, value);
    if (state.progress[id] >= mission.goal) {
      state.progress[id] = mission.goal;
      state.done[id] = true;
      save.coins += mission.reward;
      completed.push(mission);
    }
  }
  return completed;
}

/** Linhas prontas para a tela: texto, progresso (0 a 1), recompensa e se já foi feita. */
export function missionRows(save, now = new Date()) {
  const state = ensureDailyMissions(save, now);
  return state.ids.map((id) => {
    const mission = missionById(id);
    const value = state.progress[id] ?? 0;
    return { ...mission, value, ratio: Math.min(1, value / mission.goal), done: !!state.done[id] };
  });
}

/** Tempo até as missões renovarem, em segundos. */
export function secondsToReset(now = new Date()) {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.round((midnight - now) / 1000));
}
