// Horda de almas: o evento que traz os yokais todos de um lado só.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { EVENTS, HEROES, MAPS, mapById } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const newGame = (map = MAPS[0]) => {
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} }, map);
  game.view = { width: 960, height: 540 };
  game.spawnTimer = 999;
  return game;
};

test('Asakusa tem a horda de almas aos 7:00, vinda de um lado só', () => {
  const horde = EVENTS.find((e) => e.kind === 'horde');
  assert.ok(horde, 'evento de horda existe');
  assert.equal(horde.at, 420);
  assert.equal(horde.enemy, 'hitodama');
  assert.ok(mapById('asakusa').events.includes(horde));
});

test('a horda nasce toda no mesmo lado do herói', () => {
  for (let run = 0; run < 20; run++) {
    const game = newGame();
    game.spawnHorde({ enemy: 'hitodama', count: 40, label: 'Horda!' });
    assert.equal(game.enemies.length, 40);
    // Média das direções: se todos vêm do mesmo lado, o vetor médio é longo (perto de 1).
    let sx = 0;
    let sy = 0;
    for (const enemy of game.enemies) {
      const d = Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y);
      sx += (enemy.x - game.player.x) / d;
      sy += (enemy.y - game.player.y) / d;
    }
    const focus = Math.hypot(sx, sy) / game.enemies.length;
    assert.ok(focus > 0.85, `horda espalhada demais (foco ${focus.toFixed(2)})`);
  }
});

test('o evento chama a horda na hora certa e anuncia na tela', () => {
  const game = newGame();
  const horde = game.map.events.find((e) => e.kind === 'horde');
  game.eventIndex = game.map.events.indexOf(horde);
  game.bossIndex = game.map.bosses.length; // só o evento, sem chefe junto
  game.time = horde.at;
  const before = game.enemies.length;
  game.updateSpawns(0);
  assert.equal(game.enemies.length - before, horde.count);
  assert.equal(game.eventIndex, game.map.events.indexOf(horde) + 1);
  assert.ok(game.effects.some((e) => e.kind === 'banner' && e.text === horde.label));
});

test('encostado no muro da arena, a horda vem do lado aberto', () => {
  const map = MAPS.find((m) => m.arena);
  const game = newGame(map);
  // Herói colado no muro da esquerda: a horda não pode nascer do lado de fora (esquerda).
  game.player.x = -map.arena.width / 2 + 60;
  game.player.y = 0;
  for (let i = 0; i < 20; i++) {
    const angle = game.openSide();
    assert.ok(Math.cos(angle) > -0.3, `lado sem espaço escolhido (${angle.toFixed(2)} rad)`);
  }
});
