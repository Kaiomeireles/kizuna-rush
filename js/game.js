// Regras de uma partida: herói, yokais, armas, coleta, níveis e fim de jogo.
// Esta classe não desenha nada; quem desenha é o renderer.js.

import { colors } from './cores.js';
import {
  CHEST,
  CHEST_REWARDS,
  EMOTES,
  ENEMIES,
  EVOLUTIONS,
  FALLBACK_REWARDS,
  HAZARDS,
  HEAL_DROP,
  MAPS,
  META_UPGRADES,
  MAX_PASSIVE_LEVEL,
  MAX_WEAPONS,
  PASSIVES,
  RUN,
  SCALING,
  SPAWN,
  SPRITES,
  THREAT,
  WEAPONS,
  xpToNextLevel,
} from './config.js';
import { SpatialHash } from './spatial-hash.js';
import { upgradeLevel } from './storage.js';
import { HIT_FLASH, HURT_TIME, TAU, compact, dist2, lerp, pick, rand, shuffle } from './utils.js';
import { updateWeapon } from './weapons.js';
import { challengeMods } from './desafio.js';

const PLAYER_RADIUS = 15;
const ARENA_MARGIN = 36; // distância mínima do muro da arena (cada arena pode definir a sua em `margin`)
const BASE_MAGNET = 90;
// Dano por contato vem em golpes. Depois de cada golpe o herói fica
// protegido por um instante, então uma multidão não derrete a vida em
// um segundo. Cada yokai extra encostando aumenta o golpe em 25% (até 3x).
const HIT_INVULNERABILITY = 0.4;
const HIT_DAMAGE_FACTOR = 0.3; // golpe = dps x fator; um yokai sozinho tira 75% do dano por segundo de antes
const CROWD_BONUS = 0.25;
const CROWD_CAP = 8;
// Orbes fora do ímã andam até o herói, devagar no começo e cada vez mais
// rápido, para nenhum abate se perder mesmo com o herói correndo.
const ORB_DRIFT_SPEED = 55;
const ORB_DRIFT_ACCEL = 40;

export class Game {
  /**
   * @param {object} hero   entrada de HEROES
   * @param {object} save   progresso salvo (melhorias do Dojo)
   * @param {object} events { onLevelUp(choices), onGameOver(result), onSound(name) opcional }
   * @param {object} map    entrada de MAPS (ondas, chefes e eventos da partida); o primeiro mapa por padrão
   * @param {object} [options] `{ challenge }`: desafio da semana (js/desafio.js), com regras que mudam os números
   */
  constructor(hero, save, events, map = MAPS[0], options = {}) {
    this.hero = hero;
    this.spriteId = hero.id; // pasta da arte (muda quando o herói veste uma skin)
    this.emote = null; // { id, t } enquanto o herói faz um emote
    this.map = map;
    this.arena = map.arena ?? null; // arena fechada com obstáculos (mapas feitos no Blender)
    this.rule = map.rule ?? null; // regra especial do mapa (Kyoto: corredores dos torii)
    this.events = events;
    this.view = { width: 800, height: 600 };
    this.challenge = options.challenge ?? null; // Modo Desafio: regras da semana
    const mods = challengeMods(this.challenge);
    this.mods = mods;

    // Dojo: cada melhoria dá `nível x efeito` (veja META_UPGRADES em config.js).
    const meta = (id) => upgradeLevel(save, id);
    const effect = (id) => meta(id) * META_UPGRADES.find((u) => u.id === id).effect;
    const mastery = meta(`mestre-${hero.id}`); // treino pessoal deste herói
    const belt = meta('faixa'); // Faixa Preta
    const stats = {
      maxHp: Math.round((hero.stats.maxHp + effect('vida') + mastery * 4 + belt * 4) * mods.maxHp),
      speed: hero.stats.speed * (1 + effect('rapidez') + belt * 0.015) * mods.speed,
      damage: hero.stats.damage * (1 + effect('poder') + mastery * 0.03 + belt * 0.015) * mods.damage,
      area: hero.stats.area * (1 + effect('alcance')),
      cooldown: hero.stats.cooldown * (1 - effect('foco')),
      magnet: BASE_MAGNET * (1 + effect('ima')),
      regen: effect('cura'),
      coinMultiplier: (1 + effect('fortuna')) * mods.coins,
      armor: effect('armadura'), // fração do dano recebido que não passa
      iframes: HIT_INVULNERABILITY + effect('folego'),
      critChance: RUN.critChance + effect('critico'),
      xpMultiplier: (1 + effect('sabedoria')) * mods.xp,
      ultimateGain: 1 + effect('kizuna'), // carga do especial por abate
      healLuck: 1 + effect('trevo'), // multiplica a chance de onigiri dos yokais
    };
    // Nível de Ameaça. O desafio tem as próprias regras e sempre joga sem Ameaça.
    this.threat = this.challenge ? 0 : Math.max(0, Math.min(THREAT.max, save.threat ?? 0));
    stats.coinMultiplier += THREAT.coins * this.threat;
    this.revives = effect('fenix'); // vezes que o herói volta ao cair
    this.rerolls = effect('cartas'); // trocas de cartas ao subir de nível

    this.player = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: PLAYER_RADIUS,
      facing: 0,
      hp: stats.maxHp,
      hurtTimer: 0,
      invulnerable: 0,
      rooted: 0,
      stats,
    };
    this.weapons = [{ id: hero.weapon, level: 1, timer: 0.3 }];
    this.passives = {};
    this.evolutions = []; // ids das armas evoluídas nesta partida

    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.effects = [];
    this.hazards = [];
    this.texts = [];
    this.grid = new SpatialHash(64);

    this.time = 0;
    this.kills = 0;
    this.bossesDefeated = 0;
    this.devBosses = 0; // chefes chamados com a tecla B no ?dev: a partida vira teste
    this.chestsOpened = 0; // baús dourados abertos (conquistas)
    this.specialsUsed = 0; // vezes que o especial Kizuna foi usado (conquistas)
    this.damageTaken = 0; // vida perdida na partida (conquistas)
    this.level = 1;
    this.xp = 0;
    this.xpNext = xpToNextLevel(1);
    this.coins = effect('cofre');
    this.ultimateCharge = 0;
    this.pendingLevelUps = 0;
    this.chestsToOpen = 0; // baús dourados pegos e ainda não abertos
    this.choiceSource = 'level'; // de onde vêm as cartas na tela: 'level' ou 'chest'
    this.spawnTimer = 0.5;
    this.bossIndex = 0;
    this.eventIndex = 0;
    this.hazardTimer = HAZARDS.startAt;
    this.shakeAmount = 0;
    this.impacts = []; // golpes fortes recentes { x, y, power, life }: as pétalas do cenário se afastam deles
    this.state = 'playing'; // playing | levelup | paused | over
  }

  // ---------------------------------------------------------------
  // Laço principal
  // ---------------------------------------------------------------

  update(dt, input) {
    if (this.state !== 'playing') return;
    this.time += dt;

    this.updatePlayer(dt, input.direction);
    this.updateEmote(dt);
    this.updateSpawns(dt);
    this.rebuildGrid();
    this.updateEnemies(dt);
    this.updateHazards(dt);
    for (const weapon of this.weapons) updateWeapon(weapon, this, dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateEffects(dt);
    this.cleanup();

    if (this.player.hp <= 0) {
      if (this.revives > 0) this.revive();
      else return this.finish(false);
    }
    if (this.time >= RUN.duration) return this.finish(true);
    if (this.chestsToOpen > 0) this.openChest();
    else if (this.pendingLevelUps > 0) this.openLevelUp();
  }

  /** Começa um emote (só em jogo). Andar cancela. */
  playEmote(id) {
    if (this.state !== 'playing' || !EMOTES.list.some((e) => e.id === id)) return false;
    this.emote = { id, t: 0 };
    return true;
  }

  updateEmote(dt) {
    if (!this.emote) return;
    this.emote.t += dt;
    const moving = Math.hypot(this.player.vx, this.player.vy) > SPRITES.runSpeed;
    if (moving || this.emote.t >= EMOTES.duration) this.emote = null;
  }

  updatePlayer(dt, direction) {
    const { player } = this;
    const inZone = this.inRuleZone(player.x, player.y);
    if (inZone && !this.ruleZoneSeen) {
      // Primeira entrada no corredor nesta partida: um aviso rápido para o jogador entender o bônus.
      this.ruleZoneSeen = true;
      this.floatText(player.x, player.y - 34, this.rule.name, this.rule.color ?? '#ff8a4c', { big: true });
    }
    // Rede da Jorōgumo: preso, não anda. Teia no chão: anda devagar.
    player.rooted = Math.max(0, player.rooted - dt);
    const held = player.rooted > 0 ? 0 : this.webSlowAt(player);
    const boost = (inZone ? this.rule.heroSpeed : 1) * held;
    player.vx = direction.x * player.stats.speed * boost;
    player.vy = direction.y * player.stats.speed * boost;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    this.keepInArena(player);
    if (direction.x !== 0 || direction.y !== 0) player.facing = Math.atan2(direction.y, direction.x);
    player.hp = Math.min(player.stats.maxHp, player.hp + player.stats.regen * this.mods.heal * dt);
    player.hurtTimer = Math.max(0, player.hurtTimer - dt);
    player.invulnerable = Math.max(0, player.invulnerable - dt);
  }

  // ---------------------------------------------------------------
  // Yokais
  // ---------------------------------------------------------------

  /**
   * Diz se um ponto está numa zona da regra especial do mapa (em Kyoto, dentro de um corredor de torii;
   * num mapa com canal, dentro da água). `gaps` são buracos nas zonas, como as pontes sobre o canal.
   */
  inRuleZone(x, y) {
    const zones = this.rule?.zones;
    if (!zones) return false;
    const inside = (z) => Math.abs(x - z.x) <= z.w / 2 && Math.abs(y - z.y) <= z.h / 2;
    return zones.some(inside) && !(this.rule.gaps ?? []).some(inside);
  }

  /** Quanto a regra do mapa muda a velocidade deste yokai na zona. Quem nada (`swimmers`) tem o seu próprio valor. */
  ruleSpeedFor(enemy) {
    if (enemy.def.boss || !this.inRuleZone(enemy.x, enemy.y)) return 1;
    return this.rule.swimmers?.[enemy.type] ?? this.rule.yokaiSpeed;
  }

  /** Só com ?dev: chama o próximo chefe do jogo perto do herói, para testar ataques e arte sem esperar. */
  summonBossForTest() {
    const types = Object.keys(ENEMIES).filter((id) => ENEMIES[id].boss);
    const type = types[this.devBosses++ % types.length];
    const angle = rand(0, TAU);
    this.spawnEnemy(type, { x: this.player.x + Math.cos(angle) * 360, y: this.player.y + Math.sin(angle) * 360 });
    this.announce(`${ENEMIES[type].name} apareceu!`, '#ff5b4a');
    this.sound('boss');
    return type;
  }

  /** Quanto da partida já passou, de 0 a 1. */
  get progress() {
    return Math.min(1, this.time / RUN.duration);
  }

  updateSpawns(dt) {
    const boss = this.map.bosses[this.bossIndex];
    if (boss && this.time >= boss.at) {
      this.spawnEnemy(boss.type, { hpMult: boss.hpMult });
      this.announce(`${ENEMIES[boss.type].name} apareceu!`, '#ff5b4a');
      this.sound('boss');
      this.bossIndex++;
    }

    const event = this.map.events[this.eventIndex];
    if (event && this.time >= event.at) {
      if (event.kind === 'horde') this.spawnHorde(event);
      else this.spawnRing(event);
      this.eventIndex++;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0 || this.enemies.length >= RUN.maxEnemies) return;

    // Quanto mais tempo de partida, mais rápido e em grupos maiores.
    this.spawnTimer =
      Math.max(SPAWN.minInterval, SPAWN.startInterval - this.time * SPAWN.intervalDecay) *
      (1 - THREAT.spawn * this.threat) *
      this.mods.spawn;
    const batch = 1 + Math.floor(this.time / SPAWN.batchEvery);
    const pool = [...this.map.waves].reverse().find((wave) => this.time >= wave.from).pool;
    for (let i = 0; i < batch; i++) this.spawnEnemy(pick(pool));
  }

  /** Um círculo de yokais se fecha em volta do herói, com uma brecha para escapar. */
  spawnRing({ enemy, count, label }) {
    const gapCenter = rand(0, TAU);
    const gapHalf = 0.45; // radianos livres de cada lado do centro da brecha
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU;
      const fromGap = Math.abs(((angle - gapCenter + Math.PI * 3) % TAU) - Math.PI);
      if (Math.PI - fromGap < gapHalf) continue;
      this.spawnEnemy(enemy, this.edgePoint(angle));
    }
    this.announce(label, '#ffb020');
    this.sound('horn');
  }

  /**
   * Uma horda vem toda de um lado só, em fileiras, como uma onda. O lado escolhido é um dos que
   * têm espaço livre na arena, para a horda não nascer espremida contra o muro.
   */
  spawnHorde({ enemy, count, label }) {
    const center = this.openSide();
    const spread = 0.38; // metade da abertura do leque, em radianos
    const rows = 4;
    for (let i = 0; i < count; i++) {
      const row = i % rows;
      const angle = center + rand(-spread, spread);
      const point = this.edgePoint(angle);
      // Fileiras de trás nascem mais longe, então a horda chega em ondas e não toda de uma vez.
      point.x += Math.cos(angle) * row * 46;
      point.y += Math.sin(angle) * row * 46;
      this.keepInArena(point, 12);
      this.spawnEnemy(enemy, point);
    }
    this.announce(label, '#ffb020');
    this.sound('horn');
  }

  /** Direção (em radianos) de um lado com espaço: o ponto da borda que menos precisa ser empurrado. */
  openSide() {
    const options = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU + rand(-0.2, 0.2);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const reach = Math.max(this.view.width, this.view.height) / 2 + RUN.spawnRadiusPadding + 140;
      const point = { x: this.player.x + cos * reach, y: this.player.y + sin * reach };
      const wanted = { ...point };
      this.keepInArena(point, 12);
      options.push({ angle, pushed: Math.hypot(point.x - wanted.x, point.y - wanted.y) });
    }
    const least = Math.min(...options.map((o) => o.pushed));
    return pick(options.filter((o) => o.pushed <= least + 1)).angle;
  }

  spawnEnemy(type, { x, y, hpMult = 1 } = {}) {
    const def = ENEMIES[type];
    // Por padrão surge logo fora da borda da tela, em direção aleatória.
    if (x === undefined) ({ x, y } = this.edgePoint(rand(0, TAU)));
    const threatHp = 1 + THREAT.hp * this.threat * (def.boss ? 0.5 : 1);
    const hpScale = (def.boss ? hpMult : 1 + this.progress * SCALING.hp) * threatHp * this.mods.enemyHp;
    const speedScale = (def.boss ? 1 : 1 + this.progress * SCALING.speed) * this.mods.enemySpeed;
    const hp = def.hp * hpScale;
    this.enemies.push({
      type,
      def,
      x,
      y,
      hp,
      maxHp: hp,
      radius: def.radius,
      speed: def.speed * speedScale * rand(0.9, 1.1),
      knockX: 0,
      knockY: 0,
      hitFlash: 0,
      dead: false,
      alpha: 1,
      phased: false, // sumida (Kitsune): não leva nem causa dano
      timer: def.blink ? rand(...def.blink.interval) : def.dash ? rand(...def.dash.interval) : def.neck ? rand(...def.neck.interval) : 0,
      mode: 'walk', // Kitsune: walk | vanish | emerge. Tengu: walk | warn | dash. Rokurokubi: walk | aim | strike | retract
      dashAngle: 0,
      neckLength: 0, // Rokurokubi: quanto o pescoço está esticado agora
      neckHit: false, // já acertou neste bote
      // Só chefes: contagem para o próximo ataque e fase de fúria.
      attackTimer: def.boss ? 2.5 : 0,
      attackCount: 0,
      enraged: false,
    });
  }

  /**
   * Ponto logo fora da borda da tela, na direção `angle` a partir do herói.
   * Em tela larga, os yokais nascem perto das laterais e não num círculo
   * enorme, então a ação começa rápido em qualquer tamanho de tela.
   */
  edgePoint(angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const halfW = this.view.width / 2;
    const halfH = this.view.height / 2;
    const toEdge = Math.min(cos ? halfW / Math.abs(cos) : Infinity, sin ? halfH / Math.abs(sin) : Infinity);
    const distance = toEdge + RUN.spawnRadiusPadding;
    const point = { x: this.player.x + cos * distance, y: this.player.y + sin * distance };
    this.keepInArena(point, 12);
    return point;
  }

  /**
   * Mantém uma criatura dentro da arena e fora dos obstáculos. Só faz algo em mapas com `arena`.
   * `entity` precisa de x, y e (opcional) radius.
   */
  keepInArena(entity, radius = entity.radius ?? 0) {
    const { arena } = this;
    if (!arena) return;
    const margin = arena.margin ?? ARENA_MARGIN;
    const limitX = arena.width / 2 - margin - radius;
    const limitY = arena.height / 2 - margin - radius;
    entity.x = Math.max(-limitX, Math.min(limitX, entity.x));
    entity.y = Math.max(-limitY, Math.min(limitY, entity.y));
    for (const obstacle of arena.obstacles) {
      if (obstacle.solid === false) continue; // só enfeite: não bloqueia
      const dx = entity.x - obstacle.x;
      const dy = entity.y - obstacle.y;
      const min = obstacle.r + radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min) continue;
      if (d2 === 0) {
        entity.x += min; // exatamente no centro: empurra para o lado
        continue;
      }
      const d = Math.sqrt(d2);
      entity.x = obstacle.x + (dx / d) * min;
      entity.y = obstacle.y + (dy / d) * min;
    }
  }

  rebuildGrid() {
    this.grid.clear();
    for (const enemy of this.enemies) this.grid.insert(enemy);
  }

  updateEnemies(dt) {
    const { player } = this;
    const farLimit = Math.hypot(this.view.width, this.view.height) * 1.2;
    let touching = 0;
    let strongest = 0;

    for (const enemy of this.enemies) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy) || 1;

      // Yokais muito longe "reaparecem" perto do herói, para não sumir da ação.
      if (distance > farLimit && !enemy.def.boss) {
        // Reaparece do lado para onde o herói está indo.
        const point = this.edgePoint(Math.atan2(dy, dx) + rand(-0.6, 0.6));
        enemy.x = point.x;
        enemy.y = point.y;
        continue;
      }

      if (enemy.def.boss) this.updateBoss(enemy, dt);
      if (enemy.def.blink && this.updateBlink(enemy, dt)) {
        enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
        continue;
      }
      const dashing = enemy.def.dash
        ? this.updateDash(enemy, dt)
        : enemy.def.neck && this.updateNeck(enemy, dt, distance)
          ? { vx: 0, vy: 0 }
          : null;
      const enrageBoost = enemy.enraged ? enemy.def.attack.enrageSpeed : 1;
      const ruleSlow = this.ruleSpeedFor(enemy);
      let vx = (dx / distance) * enemy.speed * enrageBoost * ruleSlow;
      let vy = (dy / distance) * enemy.speed * enrageBoost * ruleSlow;
      if (dashing) {
        // Mergulho: linha reta e rápida; no aviso, fica parado.
        vx = dashing.vx;
        vy = dashing.vy;
      }

      // Separação leve para os yokais não virarem uma bolinha só.
      this.grid.query(enemy.x, enemy.y, enemy.radius * 2, (other) => {
        if (other === enemy) return;
        const ox = enemy.x - other.x;
        const oy = enemy.y - other.y;
        const min = enemy.radius + other.radius;
        const d2 = ox * ox + oy * oy;
        if (d2 > 0 && d2 < min * min) {
          const d = Math.sqrt(d2);
          const push = ((min - d) / min) * 60;
          vx += (ox / d) * push;
          vy += (oy / d) * push;
        }
      });

      if (dashing) {
        enemy.knockX = 0;
        enemy.knockY = 0;
      }
      enemy.x += (vx + enemy.knockX) * dt;
      enemy.y += (vy + enemy.knockY) * dt;
      this.keepInArena(enemy);
      enemy.knockX *= 0.85;
      enemy.knockY *= 0.85;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

      // Encostou no herói: conta para o próximo golpe.
      if (!enemy.phased && distance < enemy.radius + player.radius) {
        touching++;
        const scale = (enemy.def.boss ? 1 : 1 + this.progress * SCALING.damage) * (1 + THREAT.damage * this.threat);
        strongest = Math.max(strongest, enemy.def.dps * scale);
      }
    }

    if (touching > 0 && player.invulnerable <= 0) this.hurtPlayer(strongest, touching);
  }

  /**
   * Kitsune: anda até o cronômetro zerar, some um instante e reaparece perto do herói.
   * Devolve true enquanto está sumida, para o resto do quadro ser ignorado.
   */
  updateBlink(enemy, dt) {
    const blink = enemy.def.blink;
    enemy.timer -= dt;
    if (enemy.mode === 'walk') {
      enemy.alpha = Math.min(1, enemy.alpha + dt * 6);
      if (enemy.timer > 0) return false;
      enemy.mode = 'vanish';
      enemy.timer = blink.vanish;
      enemy.phased = true;
      this.puff(enemy);
      this.sound('vanish');
      return true;
    }
    if (enemy.mode === 'vanish') {
      // Sumida: esmaece e vai para o ponto novo, longe do herói, onde fica materializando.
      enemy.alpha = Math.max(0, enemy.alpha - dt * 8);
      if (enemy.timer > 0) return true;
      const point = this.blinkPoint(enemy, blink);
      enemy.x = point.x;
      enemy.y = point.y;
      enemy.mode = 'emerge';
      enemy.timer = blink.emerge;
      enemy.alpha = 0;
      this.puff(enemy);
      this.sound('emerge');
      return true;
    }
    // Materializando: o aro de aviso aparece, ela fica parada e intocável e só então volta a andar.
    enemy.alpha = Math.min(1, 1 - enemy.timer / blink.emerge);
    if (enemy.timer > 0) return true;
    enemy.mode = 'walk';
    enemy.phased = false;
    enemy.alpha = 1;
    enemy.timer = rand(...blink.interval);
    this.puff(enemy);
    return false;
  }

  /** Ponto de reaparição da Kitsune: na distância sorteada do herói e dentro da arena, nunca colado nele. */
  blinkPoint(enemy, blink) {
    const { player } = this;
    let best = null;
    const base = rand(0, TAU);
    for (let i = 0; i < 6; i++) {
      // Seis direções espalhadas pelo círculo: com o herói junto ao muro, ao menos uma aponta para o espaço livre.
      const angle = base + (i * TAU) / 6 + rand(-0.25, 0.25);
      const distance = rand(...blink.distance);
      const point = { x: player.x + Math.cos(angle) * distance, y: player.y + Math.sin(angle) * distance };
      this.keepInArena(point, enemy.radius);
      const apart = Math.hypot(point.x - player.x, point.y - player.y);
      if (!best || apart > best.apart) best = { ...point, apart };
      if (apart >= blink.distance[0] * 0.85) break; // parede ou obstáculo empurrou o ponto para perto: tenta outro
    }
    return best;
  }

  /** Tengu: devolve a velocidade do mergulho quando está avisando ou mergulhando; senão null. */
  updateDash(enemy, dt) {
    const dash = enemy.def.dash;
    enemy.timer -= dt;
    if (enemy.mode === 'walk') {
      if (enemy.timer > 0) return null;
      enemy.mode = 'warn';
      enemy.timer = dash.warn;
      enemy.dashAngle = Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x);
      return { vx: 0, vy: 0 };
    }
    if (enemy.mode === 'warn') {
      if (enemy.timer > 0) return { vx: 0, vy: 0 };
      enemy.mode = 'dash';
      enemy.timer = dash.duration;
      this.sound('whoosh');
    }
    if (enemy.timer <= 0) {
      enemy.mode = 'walk';
      enemy.timer = rand(...dash.interval);
      return null;
    }
    return { vx: Math.cos(enemy.dashAngle) * dash.speed, vy: Math.sin(enemy.dashAngle) * dash.speed };
  }

  /**
   * Rokurokubi: anda até o cronômetro zerar com o herói ao alcance, mira parada (linha de aviso),
   * estica o pescoço em linha reta e recolhe. Devolve true enquanto está parada nesse bote.
   */
  updateNeck(enemy, dt, distance) {
    const neck = enemy.def.neck;
    const { player } = this;
    enemy.timer -= dt;
    if (enemy.mode === 'walk') {
      if (enemy.timer > 0 || distance > neck.range) return false;
      enemy.mode = 'aim';
      enemy.timer = neck.warn;
      enemy.dashAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      enemy.neckHit = false;
      return true;
    }
    if (enemy.mode === 'aim') {
      if (enemy.timer > 0) return true;
      enemy.mode = 'strike';
      enemy.timer = neck.strike;
      this.sound('whoosh');
    }
    if (enemy.mode === 'strike') {
      enemy.neckLength = neck.length * Math.min(1, 1 - enemy.timer / neck.strike);
      if (!enemy.neckHit && player.invulnerable <= 0 && this.neckTouches(enemy, player)) {
        enemy.neckHit = true;
        const scale = (1 + this.progress * SCALING.damage) * (1 + THREAT.damage * this.threat);
        this.damagePlayer(neck.damage * scale);
        player.invulnerable = player.stats.iframes;
      }
      if (enemy.timer > 0) return true;
      enemy.mode = 'retract';
      enemy.timer = neck.retract;
    }
    enemy.neckLength = neck.length * Math.max(0, enemy.timer / neck.retract);
    if (enemy.timer > 0) return true;
    enemy.mode = 'walk';
    enemy.neckLength = 0;
    enemy.timer = rand(...neck.interval);
    return false;
  }

  /** O pescoço (segmento da Rokurokubi até a cabeça) encosta no herói? */
  neckTouches(enemy, player) {
    const ax = Math.cos(enemy.dashAngle);
    const ay = Math.sin(enemy.dashAngle);
    const along = Math.max(0, Math.min(enemy.neckLength, (player.x - enemy.x) * ax + (player.y - enemy.y) * ay));
    const reach = player.radius + enemy.def.neck.width / 2;
    return dist2(player, { x: enemy.x + ax * along, y: enemy.y + ay * along }) <= reach * reach;
  }

  /** Fumaça curta de quando a Kitsune some e aparece. */
  puff(enemy) {
    for (let i = 0; i < 8; i++) {
      this.effects.push({
        kind: 'spark',
        x: enemy.x,
        y: enemy.y,
        vx: rand(-90, 90),
        vy: rand(-90, 90),
        life: 0.4,
        maxLife: 0.4,
        color: enemy.def.color,
      });
    }
  }

  /** Golpe de contato: dano por golpe, com bônus de multidão e proteção curta. */
  hurtPlayer(dps, touching) {
    const crowd = 1 + CROWD_BONUS * Math.min(touching - 1, CROWD_CAP);
    this.damagePlayer(dps * HIT_DAMAGE_FACTOR * crowd);
    this.player.invulnerable = this.player.stats.iframes;
  }

  /** Tira vida do herói e mostra o aviso na tela. Usado por golpes e áreas de perigo. */
  damagePlayer(amount) {
    const { player } = this;
    amount *= (1 - player.stats.armor) * this.mods.enemyDamage; // Couraça de Bambu e regra do desafio
    player.hp -= amount;
    this.damageTaken += amount;
    player.hurtTimer = HURT_TIME;
    this.floatText(player.x, player.y - 28, `-${Math.round(amount)}`, colors.damage);
    this.effects.push({ kind: 'hurt', life: 0.25, maxLife: 0.25 });
    this.shake(3);
    this.sound('hurt');
  }

  /** Segundo Fôlego (Dojo): ao cair, o herói volta com 40% da vida, protegido por um instante. */
  revive() {
    const { player } = this;
    this.revives--;
    player.hp = player.stats.maxHp * 0.4;
    player.invulnerable = 2.5;
    this.effects.push({ kind: 'ring', x: player.x, y: player.y, radius: 260, life: 0.7, maxLife: 0.7, color: '#ffd23f' });
    this.announce('Segundo Fôlego!', '#ffd23f');
    this.sound('evolve');
    this.shake(8);
    this.forEnemiesInRadius(player.x, player.y, 180, (enemy) => {
      if (!enemy.def.boss) {
        enemy.knockX += (enemy.x - player.x) * 4;
        enemy.knockY += (enemy.y - player.y) * 4;
      }
    });
  }

  // ---------------------------------------------------------------
  // Áreas de perigo no chão e ataques dos chefes
  // ---------------------------------------------------------------

  /**
   * Marca uma área no chão. Primeiro avisa (delay), depois explode causando
   * dano uma vez e, se pool > 0, vira uma poça que machuca por contato.
   */
  addHazard({ x, y, radius, delay, damage, pool = 0, poolDps = 0, web = 0, slow = 1, root = 0 }) {
    this.hazards.push({ x, y, radius, delay, damage, pool, poolDps, web, slow, root, age: 0, state: 'warning', dead: false });
    this.sound('warn');
  }

  /** Quanto o herói anda dentro das teias do chão (1 = normal). Várias teias não somam: vale a mais forte. */
  webSlowAt(point) {
    let slow = 1;
    for (const h of this.hazards) {
      if (h.state !== 'web' || h.dead) continue;
      if (dist2(h, point) < (h.radius + this.player.radius * 0.5) ** 2) slow = Math.min(slow, h.slow);
    }
    return slow;
  }

  updateHazards(dt) {
    this.spawnPlayerHazards(dt);
    const { player } = this;

    for (const hazard of this.hazards) {
      hazard.age += dt;
      const inside = dist2(hazard, player) < (hazard.radius + player.radius * 0.5) ** 2;

      if (hazard.state === 'warning' && hazard.age >= hazard.delay) {
        if (inside) this.damagePlayer(hazard.damage);
        if (inside && hazard.root > 0) {
          player.rooted = Math.max(player.rooted, hazard.root);
          this.floatText(player.x, player.y - 34, 'Preso na teia!', '#f4f0ff', { big: true });
        }
        const webby = hazard.web > 0 || hazard.root > 0;
        this.effects.push({
          kind: 'explosion',
          x: hazard.x,
          y: hazard.y,
          radius: hazard.radius,
          life: 0.35,
          maxLife: 0.35,
          color: webby ? '#f4f0ff' : '#ff4d4d',
        });
        this.shake(webby ? 2 : 5);
        this.sound('burst');
        if (hazard.web > 0) {
          hazard.state = 'web';
          hazard.age = 0;
        } else if (hazard.pool > 0) {
          hazard.state = 'pool';
          hazard.age = 0;
        } else {
          hazard.dead = true;
        }
      } else if (hazard.state === 'pool') {
        if (inside) {
          player.hp -= hazard.poolDps * dt;
          this.damageTaken += hazard.poolDps * dt;
          player.hurtTimer = HURT_TIME;
        }
        if (hazard.age >= hazard.pool) hazard.dead = true;
      } else if (hazard.state === 'web' && hazard.age >= hazard.web) {
        hazard.dead = true;
      }
    }
  }

  /** De tempos em tempos, marca o chão perto de onde o herói está indo. */
  spawnPlayerHazards(dt) {
    if (this.time < HAZARDS.startAt) return;
    this.hazardTimer -= dt;
    if (this.hazardTimer > 0) return;

    const p = this.progress;
    this.hazardTimer = lerp(HAZARDS.interval[0], HAZARDS.interval[1], p) * rand(0.85, 1.15);
    const count = 1 + Math.floor(this.time / HAZARDS.countEvery);
    const delay = lerp(HAZARDS.delay[0], HAZARDS.delay[1], p);
    const withPool = this.time >= HAZARDS.poolFrom;

    for (let i = 0; i < count; i++) {
      // A primeira mira à frente do herói; as outras caem espalhadas ao redor.
      const aimed = i === 0;
      const spread = aimed ? 0 : 230;
      this.addHazard({
        x: this.player.x + this.player.vx * delay * HAZARDS.lead + rand(-spread, spread),
        y: this.player.y + this.player.vy * delay * HAZARDS.lead + rand(-spread, spread),
        radius: lerp(HAZARDS.radius[0], HAZARDS.radius[1], p) * rand(0.9, 1.1),
        delay,
        damage: lerp(HAZARDS.damage[0], HAZARDS.damage[1], p),
        pool: withPool ? HAZARDS.poolDuration : 0,
        poolDps: HAZARDS.poolDps,
      });
    }
  }

  /** Ataques do chefe, em ciclo: pancada, círculo de marcas, chamar yokais. */
  updateBoss(boss, dt) {
    const attack = boss.def.attack;
    if (!boss.enraged && boss.hp / boss.maxHp <= attack.enrageAt) {
      boss.enraged = true;
      this.announce(`${boss.def.name} enfureceu!`, '#ff5b4a');
      this.sound('boss');
      this.shake(10);
    }

    boss.attackTimer -= dt;
    if (boss.attackTimer > 0) return;
    boss.attackTimer = boss.enraged ? attack.enragedInterval : attack.interval;
    const step = boss.attackCount++ % 3;
    if (attack.kind === 'teia') {
      this.spiderAttack(boss, step);
      return;
    }
    if (attack.kind === 'cerco') {
      this.centipedeAttack(boss, step);
      return;
    }
    const { player } = this;
    const delay = attack.slamDelay * (boss.enraged ? 0.85 : 1);
    const hazard = (x, y, pool = 0) =>
      this.addHazard({ x, y, radius: attack.slamRadius, delay, damage: attack.slamDamage, pool, poolDps: attack.poolDps });

    if (step === 0) {
      // Pancada: três marcas em triângulo em volta de onde o herói vai estar.
      const cx = player.x + player.vx * delay * 0.8;
      const cy = player.y + player.vy * delay * 0.8;
      hazard(cx, cy);
      for (let i = 0; i < 2; i++) {
        const angle = rand(0, TAU);
        hazard(cx + Math.cos(angle) * attack.slamRadius * 1.5, cy + Math.sin(angle) * attack.slamRadius * 1.5);
      }
    } else if (step === 1) {
      // Círculo de marcas em volta do chefe, com uma porta aberta para escapar.
      const offset = rand(0, TAU);
      for (let i = attack.ringGap; i < attack.ringCount; i++) {
        const angle = offset + (i / attack.ringCount) * TAU;
        this.addHazard({
          x: boss.x + Math.cos(angle) * attack.ringDistance,
          y: boss.y + Math.sin(angle) * attack.ringDistance,
          radius: attack.ringRadius,
          delay,
          damage: attack.slamDamage,
          pool: attack.poolDuration,
          poolDps: attack.poolDps,
        });
      }
    } else {
      // Chama yokais e deixa uma poça de maldição sob o herói.
      for (let i = 0; i < attack.summon; i++) {
        const angle = (i / attack.summon) * TAU;
        this.spawnEnemy('hitodama', {
          x: boss.x + Math.cos(angle) * (boss.radius + 30),
          y: boss.y + Math.sin(angle) * (boss.radius + 30),
        });
      }
      hazard(player.x, player.y, attack.poolDuration);
    }
  }

  /**
   * Jorōgumo: 0 = leque de teias entre ela e o herói (deixam lento), 1 = rede em cima do herói (prende),
   * 2 = chama yokais e solta uma teia sob o herói. Tudo avisa no chão antes.
   */
  spiderAttack(boss, step) {
    const attack = boss.def.attack;
    const { player } = this;
    const quick = boss.enraged ? 0.85 : 1;
    const web = (x, y) =>
      this.addHazard({
        x,
        y,
        radius: attack.webRadius,
        delay: attack.webDelay * quick,
        damage: attack.webDamage,
        web: attack.webDuration,
        slow: attack.webSlow,
      });

    if (step === 0) {
      const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
      const reach = Math.max(attack.webRadius * 1.5, Math.min(420, Math.hypot(player.x - boss.x, player.y - boss.y)));
      for (let i = 0; i < attack.webCount; i++) {
        const spread = (i / (attack.webCount - 1) - 0.5) * 1.1; // leque de ~60 graus
        const d = reach * (0.55 + 0.45 * ((i + 1) % 2));
        web(boss.x + Math.cos(angle + spread) * d, boss.y + Math.sin(angle + spread) * d);
      }
    } else if (step === 1) {
      const delay = attack.netDelay * quick;
      this.addHazard({
        x: player.x + player.vx * delay * 0.6,
        y: player.y + player.vy * delay * 0.6,
        radius: attack.netRadius,
        delay,
        damage: attack.netDamage,
        root: attack.rootTime,
      });
    } else {
      for (let i = 0; i < attack.summon; i++) {
        const a = (i / attack.summon) * TAU;
        this.spawnEnemy(attack.summonType, { x: boss.x + Math.cos(a) * (boss.radius + 34), y: boss.y + Math.sin(a) * (boss.radius + 34) });
      }
      web(player.x, player.y);
    }
  }

  /**
   * Ōmukade: 0 = cerco de marcas em volta do herói, com uma saída só; 1 = investida, uma fila de marcas
   * do chefe até depois do herói que explode em sequência; 2 = chama kappa e marca o chão sob o herói.
   */
  centipedeAttack(boss, step) {
    const attack = boss.def.attack;
    const { player } = this;
    const quick = boss.enraged ? 0.85 : 1;

    if (step === 0) {
      const delay = attack.coilDelay * quick;
      const cx = player.x + player.vx * delay * 0.5;
      const cy = player.y + player.vy * delay * 0.5;
      const offset = rand(0, TAU);
      for (let i = attack.coilGap; i < attack.coilCount; i++) {
        const angle = offset + (i / attack.coilCount) * TAU;
        this.addHazard({
          x: cx + Math.cos(angle) * attack.coilDistance,
          y: cy + Math.sin(angle) * attack.coilDistance,
          radius: attack.coilRadius,
          delay,
          damage: attack.coilDamage,
        });
      }
    } else if (step === 1) {
      const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
      const spacing = attack.chargeRadius * 1.5;
      const count = Math.max(2, Math.round(attack.chargeLength / spacing));
      for (let i = 1; i <= count; i++) {
        this.addHazard({
          x: boss.x + Math.cos(angle) * spacing * i,
          y: boss.y + Math.sin(angle) * spacing * i,
          radius: attack.chargeRadius,
          delay: (attack.chargeDelay + i * attack.chargeStagger) * quick,
          damage: attack.chargeDamage,
        });
      }
    } else {
      for (let i = 0; i < attack.summon; i++) {
        const a = (i / attack.summon) * TAU;
        this.spawnEnemy(attack.summonType, { x: boss.x + Math.cos(a) * (boss.radius + 34), y: boss.y + Math.sin(a) * (boss.radius + 34) });
      }
      this.addHazard({
        x: player.x,
        y: player.y,
        radius: attack.coilRadius,
        delay: attack.coilDelay * quick,
        damage: attack.coilDamage,
        pool: attack.poolDuration,
        poolDps: attack.poolDps,
      });
    }
  }

  damageEnemy(enemy, amount, { knockback = 0, from = null } = {}) {
    if (enemy.dead || enemy.phased) return;
    const critical = Math.random() < this.player.stats.critChance;
    if (critical) amount *= RUN.critMultiplier;
    enemy.hp -= amount;
    enemy.hitFlash = HIT_FLASH;
    if (knockback && from && !enemy.def.boss) {
      const angle = Math.atan2(enemy.y - from.y, enemy.x - from.x);
      enemy.knockX += Math.cos(angle) * knockback;
      enemy.knockY += Math.sin(angle) * knockback;
    }
    if (critical) this.addImpact(enemy.x, enemy.y, 0.6);
    if (critical) this.floatText(enemy.x, enemy.y - enemy.radius - 4, `${Math.round(amount)}!`, '#ffd23f', { big: true });
    else this.floatText(enemy.x, enemy.y - enemy.radius, Math.round(amount), '#ffffff');
    this.sound('hit');
    if (enemy.hp <= 0) this.killEnemy(enemy);
  }

  killEnemy(enemy) {
    enemy.dead = true;
    this.kills++;
    this.addImpact(enemy.x, enemy.y, enemy.def.boss ? 3 : 1);
    if (enemy.def.boss) this.bossesDefeated++;
    this.ultimateCharge = Math.min(RUN.ultimateCharge, this.ultimateCharge + this.player.stats.ultimateGain);
    this.sound(enemy.def.boss ? 'bossdown' : 'kill');

    // Orbes de espírito (XP). Chefes soltam uma chuva delas.
    const orbs = enemy.def.boss ? 20 : 1;
    for (let i = 0; i < orbs; i++) {
      this.pickups.push({
        kind: 'xp',
        x: enemy.x + (orbs > 1 ? rand(-40, 40) : 0),
        y: enemy.y + (orbs > 1 ? rand(-40, 40) : 0),
        value: enemy.def.xp / orbs,
      });
    }
    if (Math.random() < enemy.def.coinChance) {
      this.pickups.push({ kind: 'coin', x: enemy.x + 8, y: enemy.y, value: enemy.def.coins ?? 1 });
    }
    const healChance = (HEAL_DROP.chance[enemy.type] ?? 0) * this.player.stats.healLuck;
    if (this.mods.heal > 0 && !enemy.def.boss && this.player.hp < this.player.stats.maxHp && Math.random() < healChance) {
      this.pickups.push({ kind: 'heal', x: enemy.x - 8, y: enemy.y + 6, value: HEAL_DROP.value });
    }
    if (enemy.def.boss) {
      if (this.mods.heal > 0) this.pickups.push({ kind: 'heal', x: enemy.x, y: enemy.y + 20, value: 40 });
      const chest = { kind: 'chest', x: enemy.x + 36, y: enemy.y - 12 };
      this.keepInArena(chest, CHEST.radius);
      this.pickups.push(chest);
      this.shake(12);
    }

    for (let i = 0; i < 6; i++) {
      this.effects.push({
        kind: 'spark',
        x: enemy.x,
        y: enemy.y,
        vx: rand(-120, 120),
        vy: rand(-120, 120),
        life: 0.35,
        maxLife: 0.35,
        color: enemy.def.color,
      });
    }

    // Limite de orbes no chão: as mais antigas viram XP direto.
    while (this.pickups.length > RUN.maxGems) {
      const old = this.pickups.shift();
      if (old.kind === 'xp') this.gainXp(old.value);
    }
  }

  // ---------------------------------------------------------------
  // Projéteis, coleta e efeitos
  // ---------------------------------------------------------------

  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      p.life -= dt;
      p.spin += dt * 14;
      if (p.life <= 0) {
        p.dead = true;
        continue;
      }

      if (p.kind === 'shuriken') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        this.grid.query(p.x, p.y, p.radius + 50, (enemy) => {
          if (enemy.dead || enemy.phased || p.hits.has(enemy)) return;
          const reach = p.radius + enemy.radius;
          if (dist2(p, enemy) > reach * reach) return;
          p.hits.add(enemy);
          this.damageEnemy(enemy, p.damage, { knockback: 50, from: p });
          if (p.hits.size >= p.pierce) {
            p.dead = true;
            return false;
          }
        });
      }

      if (p.kind === 'kusari') this.updateKusari(p, dt);

      if (p.kind === 'ofuda') {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const distance = Math.hypot(dx, dy);
        const step = p.speed * dt;
        if (distance <= step) {
          this.explode(p.tx, p.ty, p.blast, p.damage);
          p.dead = true;
        } else {
          p.x += (dx / distance) * step;
          p.y += (dy / distance) * step;
        }
      }
    }
  }

  /** Foice da Kusarigama: sai em linha reta até o alcance e volta ao herói, ferindo cada yokai uma vez por passada. */
  updateKusari(p, dt) {
    const { player } = this;
    p.spin += dt * 10; // além do giro padrão
    if (p.phase === 'out') {
      const step = p.speed * dt;
      p.x += Math.cos(p.angle) * step;
      p.y += Math.sin(p.angle) * step;
      p.travelled += step;
      if (p.travelled >= p.range) {
        p.phase = 'back';
        p.hits.clear(); // a volta corta de novo
      }
    } else {
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const distance = Math.hypot(dx, dy);
      const step = p.speed * 1.15 * dt;
      if (distance <= step + player.radius) {
        p.dead = true;
        return;
      }
      p.x += (dx / distance) * step;
      p.y += (dy / distance) * step;
    }
    this.grid.query(p.x, p.y, p.radius + 50, (enemy) => {
      if (enemy.dead || enemy.phased || p.hits.has(enemy)) return;
      const reach = p.radius + enemy.radius;
      if (dist2(p, enemy) > reach * reach) return;
      p.hits.add(enemy);
      this.damageEnemy(enemy, p.damage, { knockback: 40, from: p });
    });
  }

  explode(x, y, radius, damage) {
    this.forEnemiesInRadius(x, y, radius, (enemy) => {
      this.damageEnemy(enemy, damage, { knockback: 70, from: { x, y } });
    });
    this.effects.push({ kind: 'explosion', x, y, radius, life: 0.3, maxLife: 0.3, color: '#b9a4ff' });
    this.sound('explode');
  }

  updatePickups(dt) {
    const { player } = this;
    const magnet = player.stats.magnet;
    for (const item of this.pickups) {
      const d2 = dist2(item, player);
      const distance = Math.sqrt(d2) || 1;
      if (item.kind === 'chest') {
        // O baú fica onde caiu: o herói vai até ele.
      } else if (item.pulled || d2 < magnet * magnet) {
        item.pulled = true;
        const speed = 380 + (item.pullTime = (item.pullTime ?? 0) + dt) * 600;
        item.x += ((player.x - item.x) / distance) * Math.min(speed * dt, distance);
        item.y += ((player.y - item.y) / distance) * Math.min(speed * dt, distance);
      } else if (item.kind === 'xp') {
        item.age = (item.age ?? 0) + dt;
        const step = (ORB_DRIFT_SPEED + item.age * ORB_DRIFT_ACCEL) * dt;
        item.x += ((player.x - item.x) / distance) * step;
        item.y += ((player.y - item.y) / distance) * step;
      }
      const reach = player.radius + (item.kind === 'chest' ? CHEST.radius : 6);
      if (dist2(item, player) < reach ** 2) {
        item.dead = true;
        this.collect(item);
      }
    }
  }

  collect(item) {
    this.sound(item.kind === 'heal' && item.value < 20 ? 'healsmall' : item.kind);
    if (item.kind === 'xp') this.gainXp(item.value);
    if (item.kind === 'chest') this.chestsToOpen++;
    if (item.kind === 'coin') {
      this.coins += item.value;
      this.floatText(this.player.x, this.player.y - 26, `+${item.value}`, '#ffb020');
    }
    if (item.kind === 'heal') {
      this.player.hp = Math.min(this.player.stats.maxHp, this.player.hp + item.value);
      this.floatText(this.player.x, this.player.y - 26, `+${item.value}`, colors.heal);
    }
  }

  gainXp(amount) {
    this.xp += amount * this.player.stats.xpMultiplier;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.level++;
      this.xpNext = xpToNextLevel(this.level);
      this.pendingLevelUps++;
    }
  }

  updateEffects(dt) {
    for (const effect of this.effects) {
      effect.life -= dt;
      if (effect.kind === 'spark') {
        effect.x += effect.vx * dt;
        effect.y += effect.vy * dt;
      }
      if (effect.life <= 0) effect.dead = true;
    }
    for (const text of this.texts) {
      text.life -= dt;
      text.y -= 40 * dt;
      if (text.life <= 0) text.dead = true;
    }
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 30);
    for (const impact of this.impacts) impact.life -= dt;
    if (this.impacts.length && this.impacts[0].life <= 0) this.impacts = this.impacts.filter((i) => i.life > 0);
  }

  /** Anota um golpe forte (abate ou crítico) para o desenho espalhar as pétalas em volta. Só enfeite. */
  addImpact(x, y, power) {
    if (this.impacts.length >= 24) this.impacts.shift();
    this.impacts.push({ x, y, power, life: 0.3 });
  }

  cleanup() {
    compact(this.enemies);
    compact(this.projectiles);
    compact(this.pickups);
    compact(this.effects);
    compact(this.hazards);
    compact(this.texts);
  }

  // ---------------------------------------------------------------
  // Consultas usadas pelas armas
  // ---------------------------------------------------------------

  nearestEnemy(point, maxDistance) {
    let best = null;
    let bestD2 = maxDistance * maxDistance;
    for (const enemy of this.enemies) {
      const d2 = dist2(point, enemy);
      if (!enemy.dead && !enemy.phased && d2 < bestD2) {
        best = enemy;
        bestD2 = d2;
      }
    }
    return best;
  }

  forEnemiesInRadius(x, y, radius, visit) {
    this.grid.query(x, y, radius + 50, (enemy) => {
      if (enemy.dead || enemy.phased) return;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const reach = radius + enemy.radius;
      if (dx * dx + dy * dy <= reach * reach) visit(enemy);
    });
  }

  enemiesInRadius(x, y, radius) {
    const found = [];
    this.forEnemiesInRadius(x, y, radius, (enemy) => found.push(enemy));
    return found;
  }

  // ---------------------------------------------------------------
  // Especial (Kizuna)
  // ---------------------------------------------------------------

  get ultimateReady() {
    return this.ultimateCharge >= RUN.ultimateCharge;
  }

  useUltimate() {
    if (this.state !== 'playing' || !this.ultimateReady) return;
    this.ultimateCharge = 0;
    this.specialsUsed++;
    const { ultimate } = this.hero;
    const damage = ultimate.damage * this.player.stats.damage * (1 + this.time / RUN.duration);
    const reach = Math.hypot(this.view.width, this.view.height) / 2;
    this.forEnemiesInRadius(this.player.x, this.player.y, reach, (enemy) => {
      this.damageEnemy(enemy, damage, { knockback: 220, from: this.player });
    });
    this.effects.push({
      kind: 'ultimate',
      style: this.hero.id,
      x: this.player.x,
      y: this.player.y,
      radius: reach,
      life: 0.9,
      maxLife: 0.9,
      color: this.hero.color,
    });
    this.announce(ultimate.name, this.hero.color);
    this.sound('ultimate');
    this.shake(14);
  }

  // ---------------------------------------------------------------
  // Subida de nível
  // ---------------------------------------------------------------

  openLevelUp() {
    this.state = 'levelup';
    this.choiceSource = 'level';
    this.sound('levelup');
    this.events.onLevelUp(this.rollChoices());
  }

  /** Abre o baú dourado do chefe: 3 recompensas raras, o herói fica com 1. */
  openChest() {
    this.chestsToOpen--;
    this.chestsOpened++;
    this.state = 'levelup';
    this.choiceSource = 'chest';
    this.announce('Baú dourado!', '#ffd23f');
    this.events.onLevelUp(this.rollChestChoices());
  }

  /** Arma que a Forja Sagrada melhora: a de menor nível que ainda pode subir. */
  forgeTarget() {
    const growing = this.weapons.filter((w) => !WEAPONS[w.id].evolved && w.level < WEAPONS[w.id].levels.length);
    return growing.sort((a, b) => a.level - b.level)[0] ?? null;
  }

  rollChestChoices() {
    const ids = Object.keys(CHEST_REWARDS).filter((id) => id !== 'forja' || this.forgeTarget());
    return shuffle(ids)
      .slice(0, 3)
      .map((id) => ({ kind: 'chest', id, ...CHEST_REWARDS[id] }));
  }

  /** Evoluções liberadas agora: arma no nível máximo e a passiva certa já escolhida. */
  availableEvolutions() {
    return EVOLUTIONS.filter((evolution) => {
      const weapon = this.weapons.find((w) => w.id === evolution.weapon);
      return weapon && weapon.level >= WEAPONS[weapon.id].levels.length && (this.passives[evolution.passive] ?? 0) >= 1;
    });
  }

  /** Sorteia 3 opções entre armas novas, armas a melhorar e passivas. Evoluções liberadas sempre entram. */
  rollChoices() {
    const options = [];
    const owned = new Map(this.weapons.map((w) => [w.id, w]));
    const evolvedFrom = new Set(EVOLUTIONS.filter((e) => this.evolutions.includes(e.into)).map((e) => e.weapon));

    for (const [id, data] of Object.entries(WEAPONS)) {
      if (data.evolved || evolvedFrom.has(id)) continue; // arma evoluída só vem pela evolução
      const weapon = owned.get(id);
      if (weapon && weapon.level < data.levels.length) {
        options.push({ kind: 'weapon', id, name: data.name, description: data.description, level: weapon.level + 1 });
      } else if (!weapon && this.weapons.length < MAX_WEAPONS) {
        options.push({ kind: 'weapon', id, name: data.name, description: data.description, level: 1, isNew: true });
      }
    }
    for (const [id, data] of Object.entries(PASSIVES)) {
      const level = this.passives[id] ?? 0;
      if (level < MAX_PASSIVE_LEVEL) {
        options.push({ kind: 'passive', id, name: data.name, description: data.description, level: level + 1 });
      }
    }

    const evolutions = this.availableEvolutions().map((evolution) => ({
      kind: 'evolution',
      id: evolution.into,
      from: evolution.weapon,
      name: WEAPONS[evolution.into].name,
      description: WEAPONS[evolution.into].description,
    }));
    const choices = [...evolutions, ...shuffle(options)].slice(0, 3);
    if (choices.length === 0) {
      for (const [id, data] of Object.entries(FALLBACK_REWARDS)) {
        choices.push({ kind: 'reward', id, name: data.name, description: data.description });
      }
    }
    return choices;
  }

  /** Mestre das Cartas (Dojo): troca as três cartas por outras, sem gastar o nível. */
  rerollChoices() {
    if (this.rerolls <= 0 || this.state !== 'levelup') return;
    this.rerolls--;
    this.events.onLevelUp(this.choiceSource === 'chest' ? this.rollChestChoices() : this.rollChoices());
  }

  applyChoice(choice) {
    if (choice.kind === 'weapon') {
      const weapon = this.weapons.find((w) => w.id === choice.id);
      if (weapon) weapon.level++;
      else this.weapons.push({ id: choice.id, level: 1, timer: 0.2 });
    }
    if (choice.kind === 'evolution') {
      const weapon = this.weapons.find((w) => w.id === choice.from);
      weapon.id = choice.id;
      weapon.level = 1;
      weapon.timer = 0;
      this.evolutions.push(choice.id);
      this.effects.push({ kind: 'ring', x: this.player.x, y: this.player.y, radius: 220, life: 0.6, maxLife: 0.6, color: '#ffd23f' });
      this.announce(`Evolução: ${choice.name}!`, '#ffd23f');
      this.sound('evolve');
      this.shake(8);
    }
    if (choice.kind === 'passive') {
      this.passives[choice.id] = (this.passives[choice.id] ?? 0) + 1;
      PASSIVES[choice.id].apply(this.player.stats, this.player);
    }
    if (choice.kind === 'reward') {
      if (choice.id === 'onigiri') this.player.hp = Math.min(this.player.stats.maxHp, this.player.hp + 30 * this.mods.heal);
      if (choice.id === 'bolsa') this.coins += 15;
    }
    if (choice.kind === 'chest') return this.applyChestReward(choice);

    this.pendingLevelUps--;
    if (this.pendingLevelUps > 0) {
      this.events.onLevelUp(this.rollChoices());
    } else {
      this.state = 'playing';
    }
  }

  applyChestReward(choice) {
    const { player } = this;
    if (choice.id === 'forja') {
      const weapon = this.forgeTarget();
      if (weapon) weapon.level = Math.min(WEAPONS[weapon.id].levels.length, weapon.level + CHEST.forgeLevels);
    }
    if (choice.id === 'banquete') player.hp = player.stats.maxHp;
    if (choice.id === 'tesouro') this.coins += CHEST.coins;
    if (choice.id === 'kizuna') this.ultimateCharge = RUN.ultimateCharge;
    this.effects.push({ kind: 'ring', x: player.x, y: player.y, radius: 160, life: 0.5, maxLife: 0.5, color: '#ffd23f' });

    // O baú não gasta nível: se havia nível ou outro baú esperando, as cartas seguem na tela.
    if (this.chestsToOpen > 0) this.openChest();
    else if (this.pendingLevelUps > 0) this.openLevelUp();
    else this.state = 'playing';
  }

  // ---------------------------------------------------------------
  // Pausa e fim de partida
  // ---------------------------------------------------------------

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
  }

  finish(victory) {
    if (this.state === 'over') return;
    this.state = 'over';
    this.sound(victory ? 'victory' : 'gameover');
    // 1 moeda a cada 6 segundos sobrevividos, para até uma partida curta
    // render alguma coisa no Dojo.
    const survivalCoins = Math.floor(this.time / 6);
    const coinsEarned = Math.floor((this.coins + survivalCoins + (victory ? 100 : 0)) * this.player.stats.coinMultiplier);
    this.events.onGameOver({
      victory,
      heroId: this.hero.id,
      mapId: this.map.id,
      threat: this.threat,
      challenge: this.challenge?.id ?? null, // Modo Desafio: id da regra da semana
      test: this.map.test || this.devBosses > 0, // mapa de teste ou chefe chamado no ?dev: não conta
      time: this.time,
      kills: this.kills,
      bosses: this.bossesDefeated,
      chestsOpened: this.chestsOpened,
      specialsUsed: this.specialsUsed,
      damageTaken: Math.round(this.damageTaken),
      level: this.level,
      coinsEarned,
      // Build final, usada nas estatísticas de balanceamento.
      weapons: this.weapons.map(({ id, level }) => ({ id, level })),
      evolutions: [...this.evolutions],
      passives: { ...this.passives },
    });
  }

  // ---------------------------------------------------------------
  // Pequenos efeitos visuais
  // ---------------------------------------------------------------

  floatText(x, y, text, color, { big = false } = {}) {
    if (this.texts.length > 80 && !big) return;
    const life = big ? 0.8 : 0.6;
    this.texts.push({ x: x + rand(-6, 6), y, text: String(text), color, big, life, maxLife: life });
  }

  /** Avisa quem toca o som (a interface); sem ouvinte, como no simulador, não faz nada. */
  sound(name, value) {
    this.events.onSound?.(name, value);
  }

  announce(text, color) {
    this.effects.push({ kind: 'banner', text, color, life: 2, maxLife: 2 });
  }

  shake(amount) {
    this.shakeAmount = Math.max(this.shakeAmount, amount);
  }
}
