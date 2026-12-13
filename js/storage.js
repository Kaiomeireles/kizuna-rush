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
  runs: 0,
  bestTime: 0,
  muted: false,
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

export const upgradeLevel = (save, id) => save.upgrades[id] ?? 0;
