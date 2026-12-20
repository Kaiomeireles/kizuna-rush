// Comportamento de cada arma. Os números ficam em config.js;
// aqui fica só o "como ataca". Toda arma recebe os atributos já
// multiplicados pelos bônus do herói (dano, área e recarga).

import { WEAPONS } from './config.js';
import { TAU, angleDiff, angleTo, dist2, rand } from './utils.js';

/** Comportamento da arma: armas evoluídas se comportam como a arma de origem. */
export const weaponKind = (id) => WEAPONS[id].kind ?? id;

/** Atributos do nível atual da arma, já com os bônus do jogador. */
export function weaponStats(weapon, playerStats) {
  const base = WEAPONS[weapon.id].levels[weapon.level - 1];
  return {
    ...base,
    color: WEAPONS[weapon.id].color,
    damage: base.damage * playerStats.damage,
    cooldown: base.cooldown ? base.cooldown * playerStats.cooldown : 0,
    radius: base.radius ? base.radius * playerStats.area : 0,
  };
}

const BEHAVIORS = {
  // Atira no yokai mais próximo; com mais de um shuriken, abre em leque.
  shuriken(weapon, game, stats) {
    const target = game.nearestEnemy(game.player, 600);
    if (!target) return false;
    const base = angleTo(game.player, target);
    const spread = 0.18;
    for (let i = 0; i < stats.count; i++) {
      const angle = base + (i - (stats.count - 1) / 2) * spread;
      game.projectiles.push({
        kind: 'shuriken',
        sprite: weapon.id === 'fuma' ? 'fuma' : 'shuriken',
        x: game.player.x,
        y: game.player.y,
        vx: Math.cos(angle) * stats.speed,
        vy: Math.sin(angle) * stats.speed,
        radius: weapon.id === 'fuma' ? 12 : 7,
        damage: stats.damage,
        pierce: stats.pierce,
        life: 1.3,
        spin: 0,
        hits: new Set(),
      });
    }
    game.sound('shuriken');
    return true;
  },

  // Corte em arco na direção do yokai mais próximo.
  katana(weapon, game, stats) {
    const { player } = game;
    const reach = stats.radius;
    const target = game.nearestEnemy(player, reach * 1.6);
    if (!target) return false;
    const facing = angleTo(player, target);
    game.forEnemiesInRadius(player.x, player.y, reach, (enemy) => {
      const angle = angleTo(player, enemy);
      if (Math.abs(angleDiff(angle, facing)) <= stats.arc / 2) {
        game.damageEnemy(enemy, stats.damage, { knockback: 90, from: player });
      }
    });
    game.effects.push({
      kind: 'slash',
      x: player.x,
      y: player.y,
      angle: facing,
      arc: stats.arc,
      radius: reach,
      life: 0.22,
      maxLife: 0.22,
      color: game.hero.color,
    });
    game.sound('katana');
    return true;
  },

  // Lança talismãs que explodem perto de yokais aleatórios no alcance.
  ofuda(weapon, game, stats) {
    const targets = game.enemiesInRadius(game.player.x, game.player.y, stats.range);
    if (targets.length === 0) return false;
    for (let i = 0; i < stats.count; i++) {
      const target = targets[Math.floor(Math.random() * targets.length)];
      game.projectiles.push({
        kind: 'ofuda',
        sprite: weapon.id === 'granselo' ? 'granselo' : 'ofuda',
        x: game.player.x,
        y: game.player.y,
        tx: target.x + rand(-12, 12),
        ty: target.y + rand(-12, 12),
        speed: 430,
        damage: stats.damage,
        blast: stats.radius,
        spin: rand(0, TAU),
        life: 2,
      });
    }
    game.sound('ofuda');
    return true;
  },

  // Foice na ponta de uma corrente: vai até o alcance, volta até o herói e corta tudo nas duas passadas.
  // Cada foice mira um yokai diferente, dos mais próximos; sem yokais suficientes, abre em leque.
  kusarigama(weapon, game, stats) {
    const { player } = game;
    const reach = stats.range * player.stats.area;
    const targets = game.enemies
      .filter((enemy) => !enemy.dead && !enemy.phased && dist2(player, enemy) < (reach * 1.3) ** 2)
      .sort((a, b) => dist2(player, a) - dist2(player, b));
    if (targets.length === 0) return false;
    for (let i = 0; i < stats.count; i++) {
      const target = targets[i];
      const angle = target ? angleTo(player, target) : angleTo(player, targets[0]) + (i / stats.count) * TAU;
      game.projectiles.push({
        kind: 'kusari',
        x: player.x,
        y: player.y,
        angle,
        phase: 'out', // out: indo | back: voltando
        travelled: 0,
        range: reach,
        speed: stats.speed,
        radius: stats.blade ?? 17,
        color: stats.color,
        damage: stats.damage,
        spin: 0,
        life: 4,
        hits: new Set(),
      });
    }
    game.sound('kusari');
    return true;
  },

  // Onda de choque em volta do herói que empurra os yokais para longe.
  taiko(weapon, game, stats) {
    const { player } = game;
    game.forEnemiesInRadius(player.x, player.y, stats.radius, (enemy) => {
      game.damageEnemy(enemy, stats.damage, { knockback: stats.knockback, from: player });
    });
    game.effects.push({
      kind: 'ring',
      x: player.x,
      y: player.y,
      radius: stats.radius,
      life: 0.35,
      maxLife: 0.35,
      color: stats.color ?? '#ffd27a',
    });
    game.shake(4);
    game.sound('taiko');
    return true;
  },
};

/**
 * Atualiza uma arma a cada quadro. Armas com recarga disparam quando o
 * cronômetro zera; o Kitsunebi fica sempre ativo girando em volta do herói.
 */
export function updateWeapon(weapon, game, dt) {
  const stats = weaponStats(weapon, game.player.stats);
  const kind = weaponKind(weapon.id);

  if (kind === 'kitsunebi') {
    updateKitsunebi(weapon, game, dt, stats);
    return;
  }

  weapon.timer -= dt;
  if (weapon.timer > 0) return;
  const behavior = BEHAVIORS[kind];
  if (!behavior) {
    weapon.timer = 1; // arma sem comportamento conhecido (arquivo antigo no cache): ignora em vez de travar o jogo
    return;
  }
  const fired = behavior(weapon, game, stats);
  // Se não havia alvo, tenta de novo logo em vez de esperar a recarga inteira.
  weapon.timer = fired ? stats.cooldown : 0.15;
}

function updateKitsunebi(weapon, game, dt, stats) {
  weapon.angle = (weapon.angle ?? 0) + stats.spin * dt;
  const { player } = game;
  const orbRadius = 13;
  weapon.orbs = [];
  for (let i = 0; i < stats.count; i++) {
    const angle = weapon.angle + (i / stats.count) * TAU;
    const orb = {
      x: player.x + Math.cos(angle) * stats.radius,
      y: player.y + Math.sin(angle) * stats.radius,
    };
    weapon.orbs.push(orb);
    game.forEnemiesInRadius(orb.x, orb.y, orbRadius + 20, (enemy) => {
      const reach = orbRadius + enemy.radius;
      if (dist2(orb, enemy) > reach * reach) return;
      // Cada yokai só toma dano das chamas a cada "tick" segundos.
      if ((enemy.flameCooldown ?? 0) > game.time) return;
      enemy.flameCooldown = game.time + stats.tick;
      game.damageEnemy(enemy, stats.damage, { knockback: 30, from: player });
    });
  }
}
