import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { OnlineLeaderboard, fromRow } = await import('../js/online.js');

const fakeFetch =
  (log, body = '[]') =>
  async (url, init) => {
    log.push({ url: String(url), init });
    return { ok: true, status: 200, text: async () => body };
  };

test('o ranking do mundo filtra por mapa, Ameaça e semana', async () => {
  const log = [];
  const online = new OnlineLeaderboard({ url: 'https://x.supabase.co/', key: 'k' }, fakeFetch(log));
  await online.top({ scope: 'week', mapId: 'kyoto', threat: 3 });
  const url = log[0].url;
  assert.match(url, /^https:\/\/x\.supabase\.co\/rest\/v1\/scores\?/);
  assert.match(url, /week=eq\.\d{4}-W\d{2}/);
  assert.match(url, /map_id=eq\.kyoto/);
  assert.match(url, /threat=eq\.3/);
  assert.match(url, /order=score\.desc/);
});

test('Ameaça 0 é um filtro de verdade (não é "sem filtro")', async () => {
  const log = [];
  const online = new OnlineLeaderboard({ url: 'https://x.supabase.co', key: 'k' }, fakeFetch(log));
  await online.top({ threat: 0 });
  assert.match(log[0].url, /threat=eq\.0/);
  await online.top({ threat: '' });
  assert.doesNotMatch(log[1].url, /threat=/);
});

test('o envio leva mapa e Ameaça e devolve as posições', async () => {
  const log = [];
  const body = JSON.stringify([{ out_id: 'abc', out_rank: 3, out_week_rank: 1 }]);
  const online = new OnlineLeaderboard({ url: 'https://x.supabase.co', key: 'k' }, fakeFetch(log, body));
  const out = await online.submit(
    { name: 'Kaio', heroId: 'akari', time: 100, kills: 50, level: 5, victory: false, score: 1300, mapId: 'patio', threat: 2 },
    '0.3.0',
  );
  assert.deepEqual(out, { id: 'abc', rank: 3, weekRank: 1 });
  const sent = JSON.parse(log[0].init.body);
  assert.equal(sent.p_map_id, 'patio');
  assert.equal(sent.p_threat, 2);
  assert.equal(sent.p_version, '0.3.0');
});

test('linhas antigas, sem mapa nem Ameaça, viram Asakusa e Ameaça 0', () => {
  const row = fromRow({ id: '1', name: 'A', hero_id: 'yumi', seconds: 1, kills: 1, level: 1, victory: false, score: 61, created_at: 'x' });
  assert.equal(row.mapId, 'asakusa');
  assert.equal(row.threat, 0);
});

test('sem configuração o ranking fica desligado e lança erro', async () => {
  const online = new OnlineLeaderboard({ url: '', key: '' }, fakeFetch([]));
  assert.equal(online.enabled, false);
  await assert.rejects(() => online.top());
});
