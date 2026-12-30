// Balanceamento por simulação: mede o que mata o herói e quanto cada coisa rende, sem navegador.
// Uso: node tools/balanco.mjs [partidas por herói] [mapa] [dojo] [ameaça] [desafio]     (padrão: 30, asakusa, nenhum, 0 e nenhum)
// `dojo` é nenhum, metade ou tudo: simula uma conta sem treino, com metade dos níveis do Dojo ou com ele completo.
// `desafio` é o id de uma regra do Modo Desafio (js/desafio.js), por exemplo vidro ou jejum.
//
// O bot desvia dos yokais e das áreas de perigo, busca orbes e escolhe cartas de forma razoável:
// evolução primeiro, depois melhorar uma arma que já tem, depois arma nova ou passiva. Não joga como uma
// pessoa, então olhe as DIFERENÇAS entre heróis, armas e yokais, mais do que o valor absoluto.

const memory = {};
globalThis.localStorage = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => (memory[k] = v) };

const { HEROES, ENEMIES, META_UPGRADES, WEAPONS, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { loadSave } = await import('../js/storage.js');
const { CHALLENGES } = await import('../js/desafio.js');

const runs = Number(process.argv[2] ?? 30);
const map = mapById(process.argv[3] ?? 'asakusa');
const dojoMode = process.argv[4] ?? 'nenhum';
const threat = Number(process.argv[5] ?? 0);
const challenge = process.argv[6] ? CHALLENGES.find((c) => c.id === process.argv[6]) : null;
if (process.argv[6] && !challenge)
  throw new Error(`desafio desconhecido: ${process.argv[6]} (use ${CHALLENGES.map((c) => c.id).join(', ')})`);
// `solo:cura` liga só uma melhoria no nível máximo: serve para medir quanto cada uma pesa.
const dojoLevels = () =>
  Object.fromEntries(
    META_UPGRADES.map((u) => [
      u.id,
      dojoMode.startsWith('solo:')
        ? dojoMode.slice(5) === u.id
          ? u.maxLevel
          : 0
        : dojoMode === 'tudo'
          ? u.maxLevel
          : dojoMode === 'metade'
            ? Math.floor(u.maxLevel / 2)
            : 0,
    ]),
  );
const STEP = 1 / 60;

function direction(game) {
  const { player } = game;
  let x = 0;
  let y = 0;
  for (const enemy of game.enemies) {
    if (enemy.phased) continue;
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = 120 + enemy.radius;
    if (d < reach) {
      x += (dx / d) * (reach - d);
      y += (dy / d) * (reach - d);
    }
  }
  // Rokurokubi mirando: sai de lado da linha do pescoço, como um jogador faria.
  for (const enemy of game.enemies) {
    if (enemy.mode !== 'aim') continue;
    const ax = Math.cos(enemy.dashAngle);
    const ay = Math.sin(enemy.dashAngle);
    const along = (player.x - enemy.x) * ax + (player.y - enemy.y) * ay;
    if (along < 0 || along > enemy.def.neck.length + player.radius) continue;
    const side = (player.x - enemy.x) * -ay + (player.y - enemy.y) * ax; // distância com sinal até a linha
    const reach = enemy.def.neck.width + player.radius + 30;
    if (Math.abs(side) < reach) {
      const sign = side >= 0 ? 1 : -1;
      x += -ay * sign * (reach - Math.abs(side)) * 2;
      y += ax * sign * (reach - Math.abs(side)) * 2;
    }
  }
  for (const hazard of game.hazards) {
    const dx = player.x - hazard.x;
    const dy = player.y - hazard.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = hazard.radius + 55;
    if (d < reach) {
      x += (dx / d) * (reach - d) * 2;
      y += (dy / d) * (reach - d) * 2;
    }
  }
  let nearest = null;
  let best = 450;
  for (const item of game.pickups) {
    const d = Math.hypot(item.x - player.x, item.y - player.y);
    if (d < best) [nearest, best] = [item, d];
  }
  if (nearest) {
    x += ((nearest.x - player.x) / best) * 70;
    y += ((nearest.y - player.y) / best) * 70;
  }
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
}

function pick(choices) {
  const evolution = choices.find((c) => c.kind === 'evolution');
  if (evolution) return evolution;
  const upgrades = choices.filter((c) => c.kind === 'weapon' && !c.isNew);
  if (upgrades.length && Math.random() < 0.7) return upgrades[Math.floor(Math.random() * upgrades.length)];
  return choices[Math.floor(Math.random() * choices.length)];
}

/** Qual yokai está encostando no herói quando ele leva dano (o mais forte). */
function culprit(game) {
  // Pescoço esticado da Rokurokubi conta para ela, mesmo de longe.
  const neck = game.enemies.find((e) => e.mode === 'strike' && !e.dead && game.neckTouches(e, game.player));
  if (neck) return neck.type;
  let best = null;
  for (const enemy of game.enemies) {
    if (enemy.dead || enemy.phased) continue;
    if (Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y) < enemy.radius + game.player.radius + 2) {
      if (!best || enemy.def.dps > best.def.dps) best = enemy;
    }
  }
  return best ? best.type : 'área de perigo';
}

const damageBy = {};
const rows = [];
const byWeapon = {};

for (const hero of HEROES) {
  const times = [];
  let wins = 0;
  let kills = 0;
  let coins = 0;
  for (let i = 0; i < runs; i++) {
    let pending = [];
    let result = null;
    const game = new Game(
      hero,
      { ...loadSave(), upgrades: dojoLevels(), threat },
      { onLevelUp: (c) => (pending = c), onGameOver: (r) => (result = r) },
      map,
      { challenge },
    );
    game.view = { width: 1280, height: 720 };
    const original = game.damagePlayer.bind(game);
    game.damagePlayer = (amount) => {
      const who = culprit(game);
      damageBy[who] = (damageBy[who] ?? 0) + amount;
      original(amount);
    };
    while (game.state !== 'over') {
      game.update(STEP, { direction: direction(game) });
      if (game.state === 'levelup') game.applyChoice(pick(pending));
      if (game.ultimateReady) game.useUltimate();
    }
    times.push(result.time);
    kills += result.kills;
    coins += result.coinsEarned;
    if (result.victory) wins++;
    for (const w of result.weapons ?? []) {
      const entry = (byWeapon[w.id] ??= { runs: 0, time: 0, wins: 0 });
      entry.runs++;
      entry.time += result.time;
      if (result.victory) entry.wins++;
    }
  }
  times.sort((a, b) => a - b);
  rows.push({
    hero: hero.id,
    wins: wins / runs,
    avg: times.reduce((a, b) => a + b, 0) / runs,
    median: times[Math.floor(runs / 2)],
    kills: kills / runs,
    coins: coins / runs,
  });
}

const pad = (v, n) => String(v).padStart(n);
console.log(`Mapa ${map.id} · ${runs} partidas por herói${challenge ? ` · desafio ${challenge.name}` : ''}\n`);
console.log('Heróis');
for (const r of rows)
  console.log(
    `  ${r.hero.padEnd(8)} vitórias ${pad((r.wins * 100).toFixed(0), 3)}%   tempo médio ${pad(Math.round(r.avg), 4)}s   mediana ${pad(Math.round(r.median), 4)}s   abates ${pad(Math.round(r.kills), 5)}   moedas ${pad(Math.round(r.coins), 4)}`,
  );
const total = Object.values(damageBy).reduce((a, b) => a + b, 0) || 1;
console.log('\nDe onde vem o dano que o herói leva');
for (const [who, v] of Object.entries(damageBy).sort((a, b) => b[1] - a[1]))
  console.log(`  ${who.padEnd(16)} ${pad(((v / total) * 100).toFixed(0), 3)}%`);
console.log('\nArmas (tempo médio das partidas em que a arma estava na build no fim)');
for (const [id, e] of Object.entries(byWeapon).sort((a, b) => b[1].time / b[1].runs - a[1].time / a[1].runs)) {
  console.log(
    `  ${(WEAPONS[id]?.name ?? id).padEnd(18)} ${pad(e.runs, 4)} partidas   ${pad(Math.round(e.time / e.runs), 4)}s   ${pad(((e.wins / e.runs) * 100).toFixed(0), 3)}% vitórias`,
  );
}
