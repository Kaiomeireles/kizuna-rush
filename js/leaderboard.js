// Ranking. Por enquanto fica salvo no próprio aparelho.
// A interface é assíncrona (Promises) de propósito: um ranking online
// semanal pode substituir o LocalLeaderboard sem mudar o resto do jogo.

const RANKING_KEY = 'kizuna-rush:ranking:v1';
const MAX_ENTRIES = 10;

/** Pontuação: tempo sobrevivido pesa mais, abates e nível desempatam. */
export const scoreFor = ({ time, kills, level, victory }) =>
  Math.floor(time) * 10 + kills + level * 50 + (victory ? 2000 : 0);

/**
 * Identificador da semana ISO (ex.: "2026-W50"), usado pelo ranking semanal.
 * Conta em UTC, igual ao banco (supabase/schema.sql), para que a aba
 * "Semana" do ranking do mundo não mostre a semana errada no domingo à noite.
 */
export function weekId(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export class LocalLeaderboard {
  constructor(key = RANKING_KEY) {
    this.key = key;
  }

  read() {
    try {
      return JSON.parse(localStorage.getItem(this.key)) ?? [];
    } catch {
      return [];
    }
  }

  /** Lista as melhores partidas, da maior para a menor pontuação. */
  async top(limit = MAX_ENTRIES) {
    return this.read().slice(0, limit);
  }

  /** Registra uma partida e devolve a posição dela (1 = primeiro) ou null. */
  async submit(entry) {
    const record = { ...entry, week: weekId(), date: entry.date ?? new Date().toISOString() };
    const entries = [...this.read(), record]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES);
    try {
      localStorage.setItem(this.key, JSON.stringify(entries));
    } catch {
      return null;
    }
    const position = entries.indexOf(record);
    return position === -1 ? null : position + 1;
  }

  /** Atualiza o nome de uma partida já registrada (o jogador digita depois). */
  async rename(date, name) {
    const entries = this.read();
    const entry = entries.find((e) => e.date === date);
    if (!entry) return;
    entry.name = name;
    localStorage.setItem(this.key, JSON.stringify(entries));
  }
}

export const leaderboard = new LocalLeaderboard();
