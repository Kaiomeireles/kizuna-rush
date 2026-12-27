// Simula partidas com um bot para medir o balanceamento, sem navegador.
// Uso: node tools/simular.mjs 20   (20 partidas por herói)
//
// O bot foge dos yokais próximos, desvia das áreas de perigo, busca orbes de espírito e escolhe cartas
// ao acaso. Não joga como uma pessoa, mas mostra diferenças grandes entre
// heróis, armas e passivas.

const memory = {};
globalThis.localStorage = {
  getItem: (key) => memory[key] ?? null,
  setItem: (key, value) => (memory[key] = value),
};

const { HEROES } = await import('../js/config.js');
const { Game } = await import('../js/game.js');
const { loadSave } = await import('../js/storage.js');
const { recordRun, summarize } = await import('../js/stats.js');

const runsPerHero = Number(process.argv[2] ?? 20);
const STEP = 1 / 60;

function botDirection(game) {
  const { player } = game;
  let x = 0;
  let y = 0;
  for (const enemy of game.enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 110) {
      x += (dx / d) * (110 - d);
      y += (dy / d) * (110 - d);
    }
  }
  // Desvia das áreas de perigo no chão, como um jogador faria.
  for (const hazard of game.hazards) {
    const dx = player.x - hazard.x;
    const dy = player.y - hazard.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = hazard.radius + 50;
    if (d < reach) {
      x += (dx / d) * (reach - d) * 2;
      y += (dy / d) * (reach - d) * 2;
    }
  }
  let nearest = null;
  let best = 400;
  for (const item of game.pickups) {
    const d = Math.hypot(item.x - player.x, item.y - player.y);
    if (d < best) [nearest, best] = [item, d];
  }
  if (nearest) {
    x += ((nearest.x - player.x) / best) * 60;
    y += ((nearest.y - player.y) / best) * 60;
  }
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
}

for (const hero of HEROES) {
  for (let i = 0; i < runsPerHero; i++) {
    let pending = [];
    const game = new Game(hero, loadSave(), {
      onLevelUp: (choices) => (pending = choices),
      onGameOver: recordRun,
    });
    game.view = { width: 1280, height: 720 };
    while (game.state !== 'over') {
      game.update(STEP, { direction: botDirection(game) });
      if (game.state === 'levelup') game.applyChoice(pending[Math.floor(Math.random() * pending.length)]);
      if (game.ultimateReady) game.useUltimate();
    }
  }
}

const summary = summarize();
const table = (group) =>
  Object.entries(group)
    .sort((a, b) => b[1].winRate - a[1].winRate)
    .map(
      ([id, s]) =>
        `  ${id.padEnd(12)} ${String(s.runs).padStart(4)} partidas  ${(s.winRate * 100).toFixed(0).padStart(3)}% vitórias  ${s.averageTime}s em média`,
    )
    .join('\n');

console.log(`${summary.totalRuns} partidas simuladas\n`);
console.log(`Heróis\n${table(summary.heroes)}\n`);
console.log(`Armas\n${table(summary.weapons)}\n`);
console.log(`Passivas\n${table(summary.passives)}`);
