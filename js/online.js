// Ranking global, falando com o Supabase pela API REST (PostgREST).
// Tem a mesma ideia do LocalLeaderboard (leaderboard.js): métodos
// assíncronos que o jogo chama sem saber de onde vêm os dados.
//
// Se a rede cair ou o ranking não estiver configurado, os métodos
// lançam erro e quem chamou mostra o ranking local no lugar.

import { weekId } from './leaderboard.js';

const TIMEOUT_MS = 6000;
const DEVICE_KEY = 'kizuna-rush:device:v1';
const COLUMNS = 'id,name,hero_id,seconds,kills,level,victory,score,created_at,map_id,threat';

/** Identificador anônimo do aparelho, usado só para limitar abuso e permitir trocar o nome. */
export function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = globalThis.crypto?.randomUUID?.() ?? `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return `anon-${Math.random().toString(36).slice(2, 14)}`;
  }
}

/** Converte uma linha do banco para o formato que a tela de ranking já usa. */
export const fromRow = (row) => ({
  id: row.id,
  name: row.name,
  heroId: row.hero_id,
  time: row.seconds,
  kills: row.kills,
  level: row.level,
  victory: row.victory,
  score: row.score,
  date: row.created_at,
  mapId: row.map_id ?? 'asakusa',
  threat: row.threat ?? 0,
});

export class OnlineLeaderboard {
  /**
   * @param {{url: string, key: string}} config
   * @param {typeof fetch} fetchImpl  trocável nos testes
   */
  constructor({ url, key }, fetchImpl = globalThis.fetch?.bind(globalThis)) {
    this.url = (url ?? '').replace(/\/+$/, '');
    this.key = key ?? '';
    this.fetch = fetchImpl;
  }

  get enabled() {
    return Boolean(this.url && this.key && this.fetch);
  }

  async request(path, { method = 'GET', body } = {}) {
    if (!this.enabled) throw new Error('ranking online desligado');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await this.fetch(`${this.url}/rest/v1/${path}`, {
        method,
        signal: controller.signal,
        headers: {
          apikey: this.key,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`ranking online respondeu ${response.status}`);
      const text = await response.text();
      return text ? JSON.parse(text) : null;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Melhores partidas. scope: 'week' (semana atual) ou 'all' (de sempre).
   * mapId e threat (opcionais) filtram: a Ameaça 5 não deve competir com a 0.
   */
  async top({ scope = 'all', limit = 20, mapId = '', threat = '' } = {}) {
    const week = scope === 'week' ? `&week=eq.${encodeURIComponent(weekId())}` : '';
    const map = mapId ? `&map_id=eq.${encodeURIComponent(mapId)}` : '';
    const level = threat !== '' && threat !== null && threat !== undefined ? `&threat=eq.${Number(threat)}` : '';
    const rows = await this.request(`scores?select=${COLUMNS}&order=score.desc&limit=${limit}${week}${map}${level}`);
    return rows.map(fromRow);
  }

  /** Envia uma partida. Devolve { id, rank, weekRank } (1 = primeiro lugar do mundo). */
  async submit(entry, version) {
    const rows = await this.request('rpc/submit_score', {
      method: 'POST',
      body: {
        p_device: deviceId(),
        p_name: entry.name,
        p_hero_id: entry.heroId,
        p_seconds: entry.time,
        p_kills: entry.kills,
        p_level: entry.level,
        p_victory: entry.victory,
        p_score: entry.score,
        p_version: version ?? null,
        p_map_id: entry.mapId ?? 'asakusa',
        p_threat: entry.threat ?? 0,
      },
    });
    const row = rows?.[0];
    if (!row) throw new Error('ranking online não devolveu a posição');
    return { id: row.out_id, rank: Number(row.out_rank), weekRank: Number(row.out_week_rank) };
  }

  /** Troca o nome de uma partida enviada há pouco. */
  async rename(id, name) {
    await this.request('rpc/rename_score', {
      method: 'POST',
      body: { p_id: id, p_device: deviceId(), p_name: name },
    });
  }
}
