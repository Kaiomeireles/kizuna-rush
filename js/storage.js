// Salva o progresso permanente (moedas e Dojo) no localStorage do navegador.

const SAVE_KEY = 'kizuna-rush:save:v1';

const defaultSave = () => ({
  coins: 0,
  upgrades: {}, // { vida: 2, poder: 1, ... }
  threat: 0, // nível de Ameaça escolhido (0 a 5)
  threatCleared: -1, // maior nível de Ameaça em que já venceu (-1 = nenhum)
  selectedHero: 'akari',
  selectedMap: 'asakusa',
  wins: {}, // { asakusa: true }: mapas em que já venceu
  bestTimeByMap: {}, // { asakusa: 540 }: melhor tempo em segundos
  evolutions: {}, // { fuma: true }: evoluções de arma já descobertas
  playerName: '',
  ownedSkins: {}, // { 'akari-oni': true }: skins compradas
  skins: {}, // { akari: 'akari-oni' }: skin vestida por herói (sem entrada = uniforme original)
  runs: 0,
  totals: null, // { kills, seconds, wins, bosses }: somas de todas as partidas (null = ainda não calculado)
  missions: null, // { day, ids, progress, done }: missões diárias de hoje (js/missoes.js)
  achievements: {}, // { 'mil-almas': '2026-12-21T15:00:00.000Z' }: conquistas e quando saíram (js/conquistas.js)
  heroWins: {}, // { akari: true }: heróis que já venceram uma partida
  bestTime: 0,
  muted: false,
  fixedJoystick: false, // joystick fixo no canto (celular)
  showFps: false,
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const data = JSON.parse(raw);
    return {
      ...defaultSave(),
      ...data,
      upgrades: { ...(data.upgrades ?? {}) },
      wins: { ...(data.wins ?? {}) },
      bestTimeByMap: { ...(data.bestTimeByMap ?? {}) },
      evolutions: { ...(data.evolutions ?? {}) },
      ownedSkins: { ...(data.ownedSkins ?? {}) },
      skins: { ...(data.skins ?? {}) },
      achievements: { ...(data.achievements ?? {}) },
      heroWins: { ...(data.heroWins ?? {}) },
    };
  } catch {
    // Navegação privada ou save corrompido: começa do zero sem travar o jogo.
    return defaultSave();
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Sem espaço ou sem permissão: o jogo continua, só não salva.
  }
}

export const emptyTotals = () => ({ kills: 0, seconds: 0, wins: 0, bosses: 0 });

/** Soma uma partida nas estatísticas totais do jogador. */
export function addRunToTotals(save, result) {
  const totals = (save.totals ??= emptyTotals());
  totals.kills += result.kills ?? 0;
  totals.seconds += Math.floor(result.time ?? 0);
  totals.bosses += result.bosses ?? 0;
  if (result.victory) totals.wins += 1;
  return totals;
}

export const upgradeLevel = (save, id) => save.upgrades[id] ?? 0;
