// Desenha o mundo no canvas. Lê o estado do Game, mas nunca altera regras.

import { colors } from './cores.js';
import { QUALITY_LEVELS } from './qualidade.js';
import { EMOTES, MAPS, WEAPONS } from './config.js';
import { SpriteLibrary } from './sprites.js';
import { HIT_FLASH, HURT_TIME, TAU, hurtPose, rand, viewZoom } from './utils.js';

const GRID = 96; // espaçamento das linhas da rua
const DECOR_CELL = 420; // tamanho do bloco usado para sortear decoração
const PETALS = 40;
const PETAL_PUSH = { radius: 150, force: 260 }; // quão longe e quão forte um golpe empurra as pétalas
const RAIN_DROPS = 120;
const FIREFLIES = 34;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    // Quem pede menos movimento no sistema não vê o corpo achatar ao levar golpe.
    this.calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.sprites = new SpriteLibrary();
    this.sprites.loadAll();
    this.sprites.loadYokai();
    this.sprites.loadProps();
    this.sprites.loadProjectiles();
    this.sprites.loadEffects();
    this.sprites.loadChest();
    this.map = MAPS[0]; // mapa desenhado; a partida troca para o dela
    this.arenaImages = new Map(); // fundo de cada mapa com arena, carregado quando preciso
    this.animOffsets = new WeakMap(); // cada yokai anda em um ponto diferente do ciclo
    this.seenImpacts = new WeakSet(); // golpes que já empurraram as pétalas
    this.petals = Array.from({ length: PETALS }, () => this.newPetal(true));
    this.rain = Array.from({ length: RAIN_DROPS }, () => this.newDrop(true));
    this.fireflies = Array.from({ length: FIREFLIES }, () => this.newFirefly());
    this.quality = QUALITY_LEVELS[0]; // o main.js baixa quando o aparelho não aguenta 60 quadros
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** Troca o nível de qualidade (resolução e quantidade de partículas de fundo). */
  setQuality(level) {
    this.quality = level;
    this.resize();
  }

  /** Quantas partículas de uma lista desenhar no nível atual. */
  particleCount(list) {
    return Math.ceil(list.length * this.quality.particles);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.dpr);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    // Mundo visível na partida: igual à tela, ou maior em tela estreita (modo retrato).
    this.zoom = viewZoom(this.width);
    this.worldWidth = this.width / this.zoom;
    this.worldHeight = this.height / this.zoom;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  newPetal(anywhere = false) {
    return {
      x: rand(0, window.innerWidth),
      y: anywhere ? rand(0, window.innerHeight) : rand(-40, -10),
      size: rand(3, 6),
      speed: rand(25, 60),
      sway: rand(0, TAU),
      spin: rand(0, TAU),
      vx: 0, // empurrão dos golpes (some aos poucos)
      vy: 0,
    };
  }

  newDrop(anywhere = false) {
    return {
      x: rand(-100, window.innerWidth + 100),
      y: anywhere ? rand(0, window.innerHeight) : rand(-60, -10),
      len: rand(10, 24),
      speed: rand(700, 1100),
    };
  }

  newFirefly() {
    return { x: rand(0, window.innerWidth), y: rand(0, window.innerHeight), phase: rand(0, TAU), speed: rand(6, 18), drift: rand(0, TAU) };
  }

  /** Quadro do menu: só o cenário com a câmera passeando devagar. */
  renderIdle(time, dt) {
    let camera = { x: time * 30, y: time * 12 };
    const { arena } = this.map;
    if (arena) {
      // Em arena fechada a câmera passeia por dentro dela, indo e voltando.
      const rx = Math.max(0, (arena.width - this.width) / 2 - 20);
      const ry = Math.max(0, (arena.height - this.height) / 2 - 20);
      camera = { x: Math.sin(time * 0.07) * rx - this.width / 2, y: Math.sin(time * 0.05 + 1) * ry - this.height / 2 };
    }
    this.drawBackground(camera);
    this.drawAmbient(camera, dt);
    this.drawPetals(dt);
  }

  render(game, input, dt) {
    const { ctx, zoom } = this;
    this.map = game.map;
    const shake = game.shakeAmount;
    const camera = {
      x: game.player.x - this.worldWidth / 2 + (shake ? rand(-shake, shake) : 0),
      y: game.player.y - this.worldHeight / 2 + (shake ? rand(-shake, shake) : 0),
    };

    // O mundo é desenhado em escala `zoom`; durante ele, width e height valem o tamanho do mundo visível.
    const screen = { width: this.width, height: this.height };
    this.width = this.worldWidth;
    this.height = this.worldHeight;
    ctx.save();
    ctx.scale(zoom, zoom);
    try {
      this.drawWorld(game, camera, dt);
    } finally {
      ctx.restore();
      this.width = screen.width;
      this.height = screen.height;
    }

    this.drawAmbient(camera, dt);
    this.drawPetals(dt, game, camera);
    this.drawScreenEffects(game);
    this.drawJoystick(input.joystickVisual);
  }

  /** Chão, yokais, herói e golpes, em coordenadas do mundo. */
  drawWorld(game, camera, dt) {
    const { ctx } = this;
    this.drawBackground(camera);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    this.drawPickups(game);
    this.drawRuleZones(game);
    this.drawHazards(game);
    this.drawEffects(game, 'ground');
    this.drawObstacles(game, 'back');
    this.drawEnemies(game);
    this.drawWeapons(game);
    this.drawPlayer(game);
    if (game.player.rooted > 0) this.drawWeb(game.player.x, game.player.y, game.player.radius * 2.2, Math.min(1, game.player.rooted / 0.3));
    this.drawObstacles(game, 'front');
    this.drawProjectiles(game);
    this.drawEffects(game, 'top');
    this.drawPlayerHealth(game, dt);
    this.drawTexts(game);
    ctx.restore();
  }

  // ---------- Ambiente ----------

  /** Clima por cima do mundo (`map.ambient`): chuva de neon, névoa de montanha ou vagalumes. */
  drawAmbient(camera, dt) {
    const kind = this.map.ambient;
    const { ctx, width, height } = this;
    if (kind === 'rain') {
      ctx.strokeStyle = 'rgba(170, 220, 255, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0, n = this.particleCount(this.rain); i < n; i++) {
        const drop = this.rain[i];
        drop.y += drop.speed * dt;
        drop.x -= drop.speed * 0.18 * dt;
        if (drop.y > height + 20 || drop.x < -120) Object.assign(drop, this.newDrop(false), { x: rand(0, width + 140) });
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x + drop.len * 0.18, drop.y - drop.len);
      }
      ctx.stroke();
    } else if (kind === 'mist') {
      this.drawMist(camera);
    } else if (kind === 'fireflies') {
      const t = performance.now() / 1000;
      for (let i = 0, n = this.particleCount(this.fireflies); i < n; i++) {
        const fly = this.fireflies[i];
        fly.x += Math.cos(fly.drift + t * 0.4) * fly.speed * dt;
        fly.y += Math.sin(fly.drift * 1.3 + t * 0.5) * fly.speed * dt;
        if (fly.x < -20) fly.x = width + 20;
        if (fly.x > width + 20) fly.x = -20;
        if (fly.y < -20) fly.y = height + 20;
        if (fly.y > height + 20) fly.y = -20;
        const glow = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6 + fly.phase));
        const halo = ctx.createRadialGradient(fly.x, fly.y, 0, fly.x, fly.y, 11);
        halo.addColorStop(0, `rgba(255, 240, 150, ${0.9 * glow})`);
        halo.addColorStop(1, 'rgba(255, 240, 150, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(fly.x - 11, fly.y - 11, 22, 22);
      }
    }
  }

  // ---------- Obstáculos ----------

  /**
   * Obstáculos da arena. Os que estão atrás do herói (mais ao norte) são desenhados antes dele e os da frente
   * depois, para ele passar por trás e pela frente de cada peça.
   */
  drawObstacles(game, layer) {
    const { arena } = game;
    if (!arena) return;
    const { ctx } = this;
    const view = { x: game.player.x, y: game.player.y };
    for (const obstacle of arena.obstacles) {
      if (obstacle.draw === false || obstacle.type === 'lago') continue; // só colisão, ou já faz parte do chão
      const behind = obstacle.y <= view.y;
      if ((layer === 'back') !== behind) continue;
      if (Math.abs(obstacle.x - view.x) > this.width / 2 + 160 || Math.abs(obstacle.y - view.y) > this.height / 2 + 160) continue;
      // sombra no chão (`sr` muda o tamanho; 0 desliga)
      const shadow = obstacle.sr ?? obstacle.r;
      if (shadow > 0) {
        ctx.fillStyle = 'rgba(8, 5, 20, 0.32)';
        ctx.beginPath();
        ctx.ellipse(obstacle.x, obstacle.y, shadow * 1.15, shadow * 0.6, 0, 0, TAU);
        ctx.fill();
      }
      if (!this.sprites.drawProp(ctx, obstacle.type, obstacle.x, obstacle.y)) {
        ctx.fillStyle = '#8d8aa0'; // sem arte: um círculo do tamanho da colisão
        ctx.beginPath();
        ctx.arc(obstacle.x, obstacle.y - obstacle.r * 0.4, obstacle.r, 0, TAU);
        ctx.fill();
      }
    }
  }

  // ---------- Cenário ----------

  /** Imagem do chão da arena (renderizada no Blender), carregada na primeira vez que o mapa aparece. */
  arenaImage(arena) {
    let entry = this.arenaImages.get(arena.image);
    if (!entry) {
      entry = { image: new Image(), ok: false };
      entry.image.onload = () => {
        entry.ok = true;
      };
      entry.image.src = new URL(`../${arena.image}`, import.meta.url).href;
      this.arenaImages.set(arena.image, entry);
    }
    return entry.ok ? entry.image : null;
  }

  /** Arena fechada: o chão do Blender no lugar certo do mundo e o escuro de fora do muro. */
  drawArenaGround(camera) {
    const { ctx, width, height } = this;
    const { arena, palette } = this.map;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, palette.skyTop);
    gradient.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    const image = this.arenaImage(arena);
    if (image) ctx.drawImage(image, -arena.width / 2 - camera.x, -arena.height / 2 - camera.y, arena.width, arena.height);
  }

  drawBackground(camera) {
    if (this.map.arena) return this.drawArenaGround(camera);
    const { ctx, width, height } = this;
    const { palette, scenery } = this.map;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, palette.skyTop);
    gradient.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Linhas da rua (presas ao mundo, por isso se movem com a câmera).
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const offsetX = -((camera.x % GRID) + GRID) % GRID;
    const offsetY = -((camera.y % GRID) + GRID) % GRID;
    for (let x = offsetX; x < width; x += GRID) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = offsetY; y < height; y += GRID) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Decoração sorteada por bloco: sempre a mesma no mesmo lugar.
    const startX = Math.floor(camera.x / DECOR_CELL) - 1;
    const startY = Math.floor(camera.y / DECOR_CELL) - 1;
    const endX = Math.floor((camera.x + width) / DECOR_CELL) + 1;
    const endY = Math.floor((camera.y + height) / DECOR_CELL) + 1;
    for (let cy = startY; cy <= endY; cy++) {
      for (let cx = startX; cx <= endX; cx++) {
        const h = hash(cx, cy);
        const x = cx * DECOR_CELL + (h % 300) + 60 - camera.x;
        const y = cy * DECOR_CELL + ((h >> 8) % 300) + 60 - camera.y;
        if (scenery === 'kyoto') this.decorateKyoto(h, x, y);
        else this.decorateAsakusa(h, x, y);
      }
    }
    if (scenery === 'kyoto') this.drawMist(camera);
  }

  decorateAsakusa(h, x, y) {
    const kind = h % 7;
    if (kind === 0 || kind === 3) this.drawLantern(x, y);
    else if (kind === 1) this.drawTorii(x, y);
  }

  /**
   * Kyoto: fileiras de torii formando corredores, lanternas de pedra, bordos vermelhos,
   * estátuas de raposa e lanternas de papel.
   */
  decorateKyoto(h, x, y) {
    const kind = h % 9;
    if (kind === 0 || kind === 1) {
      // Fileira de cinco portões, na horizontal ou na vertical.
      const vertical = (h >> 4) % 2 === 1;
      for (let i = 0; i < 5; i++) {
        const gx = vertical ? x : x + (i - 2) * 128;
        const gy = vertical ? y + (i - 2) * 92 : y;
        if (!this.sprites.drawProp(this.ctx, 'torii', gx, gy)) this.drawTorii(gx, gy);
      }
    } else if (kind === 2 || kind === 3) {
      if (!this.sprites.drawProp(this.ctx, 'ishidoro', x, y)) this.drawStoneLantern(x, y);
    } else if (kind === 4 || kind === 5) {
      if (!this.sprites.drawProp(this.ctx, 'momiji', x, y)) this.drawMaple(x, y);
    } else if (kind === 6) {
      if (!this.sprites.drawProp(this.ctx, 'estatua', x, y)) this.drawStoneLantern(x, y);
    } else if (kind === 7) {
      if (!this.sprites.drawProp(this.ctx, 'chochin', x, y)) this.drawLantern(x, y);
    }
  }

  drawStoneLantern(x, y) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 18, 6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8a8499';
    ctx.fillRect(x - 5, y - 18, 10, 24); // coluna
    ctx.fillRect(x - 14, y - 26, 28, 9); // caixa de luz
    ctx.fillStyle = '#ffcc7a';
    ctx.fillRect(x - 8, y - 24, 16, 5);
    ctx.fillStyle = '#6f6a7d';
    ctx.fillRect(x - 18, y - 34, 36, 9); // telhado
  }

  drawMaple(x, y) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 34, 10, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3b2418';
    ctx.fillRect(x - 5, y - 34, 10, 38);
    for (const [dx, dy, r, color] of [
      [0, -62, 34, '#c9332a'],
      [-22, -48, 24, '#e2552d'],
      [22, -50, 25, '#d94427'],
      [4, -78, 22, '#ee6a35'],
    ]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, r, 0, TAU);
      ctx.fill();
    }
  }

  /** Névoa vermelha de montanha: faixas que sobem do chão, presas à tela. */
  drawMist(camera) {
    const { ctx, width, height } = this;
    const sway = Math.sin((camera.x + camera.y) * 0.002) * 20;
    const mist = ctx.createLinearGradient(0, height * 0.55, 0, height);
    mist.addColorStop(0, 'rgba(255, 91, 74, 0)');
    mist.addColorStop(1, `rgba(255, 91, 74, ${0.1 + sway * 0.001})`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);
  }

  drawLantern(x, y) {
    const { ctx } = this;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 60);
    glow.addColorStop(0, 'rgba(255, 91, 74, 0.35)');
    glow.addColorStop(1, 'rgba(255, 91, 74, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 60, y - 60, 120, 120);
    ctx.fillStyle = '#c9332a';
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 15, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2a1408';
    ctx.fillRect(x - 7, y - 18, 14, 4);
    ctx.fillRect(x - 7, y + 14, 14, 4);
  }

  drawTorii(x, y) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(214, 58, 46, 0.55)';
    ctx.fillRect(x - 34, y - 30, 7, 60); // pilar esquerdo
    ctx.fillRect(x + 27, y - 30, 7, 60); // pilar direito
    ctx.fillRect(x - 46, y - 40, 92, 8); // viga de cima (kasagi)
    ctx.fillRect(x - 38, y - 24, 76, 5); // viga de baixo (nuki)
  }

  /**
   * Pétalas caindo por cima da tela. Abates e críticos perto delas as empurram para longe (`game.impacts`),
   * mais forte quanto mais perto, e o empurrão some em menos de um segundo.
   */
  drawPetals(dt, game, camera) {
    const { ctx } = this;
    const fresh = (game?.impacts ?? []).filter((impact) => !this.seenImpacts.has(impact));
    for (const impact of fresh) this.seenImpacts.add(impact);
    const drag = Math.exp(-3 * dt);
    ctx.fillStyle = this.map.palette.petal;
    for (let i = 0, n = this.particleCount(this.petals); i < n; i++) {
      const p = this.petals[i];
      for (const impact of fresh) {
        const dx = p.x - (impact.x - camera.x) * this.zoom; // pétalas ficam na tela; o golpe, no mundo
        const dy = p.y - (impact.y - camera.y) * this.zoom;
        const reach = PETAL_PUSH.radius * Math.min(1.6, impact.power);
        const d = Math.hypot(dx, dy);
        if (d >= reach || d === 0) continue;
        const push = PETAL_PUSH.force * impact.power * (1 - d / reach);
        p.vx += (dx / d) * push;
        p.vy += (dy / d) * push;
        p.spin += impact.power * 2;
      }
      p.vx *= drag;
      p.vy *= drag;
      p.sway += dt * 1.5;
      p.spin += dt * 2;
      p.y += (p.speed + p.vy) * dt;
      p.x += Math.sin(p.sway) * 20 * dt - 10 * dt + p.vx * dt;
      if (p.y > this.height + 10 || p.y < -60 || p.x < -20 || p.x > this.width + 60) this.petals[i] = this.newPetal();
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.spin, 0, TAU);
      ctx.fill();
    }
  }

  // ---------- Entidades ----------

  drawPickups(game) {
    const { ctx } = this;
    for (const item of game.pickups) {
      if (item.kind === 'xp') {
        const size = item.value >= 3 ? 7 : 5;
        ctx.fillStyle = '#5ad1ff';
        ctx.beginPath();
        ctx.moveTo(item.x, item.y - size);
        ctx.lineTo(item.x + size * 0.7, item.y);
        ctx.lineTo(item.x, item.y + size);
        ctx.lineTo(item.x - size * 0.7, item.y);
        ctx.fill();
      } else if (item.kind === 'coin') {
        // Moeda antiga japonesa: dourada com furo quadrado no meio.
        ctx.fillStyle = '#ffb020';
        ctx.beginPath();
        ctx.arc(item.x, item.y, 7, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#3a2400';
        ctx.fillRect(item.x - 2, item.y - 2, 4, 4);
      } else if (item.kind === 'heal') {
        // Onigiri: triângulo de arroz com faixa de alga. O dos yokais comuns é menor e balança de leve.
        const small = item.value < 20;
        ctx.save();
        ctx.translate(item.x, item.y + (small ? Math.sin(game.time * 5 + item.x) * 1.5 : 0));
        if (small) ctx.scale(0.62, 0.62);
        ctx.translate(-item.x, -item.y);
        ctx.fillStyle = '#f6f2e8';
        ctx.beginPath();
        ctx.moveTo(item.x, item.y - 11);
        ctx.lineTo(item.x + 11, item.y + 8);
        ctx.lineTo(item.x - 11, item.y + 8);
        ctx.fill();
        ctx.fillStyle = '#1f3b2a';
        ctx.fillRect(item.x - 5, item.y + 1, 10, 7);
        ctx.restore();
      } else if (item.kind === 'chest') {
        this.drawChest(item.x, item.y, game.time);
      }
    }
  }

  /** Baú dourado do chefe: caixa laqueada com faixas de ouro, brilho pulsando e um leve pulo. */
  drawChest(x, y, time) {
    const { ctx } = this;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    const hop = Math.abs(Math.sin(time * 3)) * -4;
    ctx.save();
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 42);
    glow.addColorStop(0, `rgba(255, 210, 63, ${0.35 + 0.25 * pulse})`);
    glow.addColorStop(1, 'rgba(255, 210, 63, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 42, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 13, 16, 5, 0, 0, TAU);
    ctx.fill();
    ctx.translate(x, y + hop);
    if (this.sprites.drawChest(ctx, 0, 8)) {
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#8a1c24'; // corpo laqueado
    ctx.fillRect(-15, -4, 30, 16);
    ctx.fillStyle = '#a8262f'; // tampa
    ctx.beginPath();
    ctx.moveTo(-15, -4);
    ctx.lineTo(-13, -13);
    ctx.lineTo(13, -13);
    ctx.lineTo(15, -4);
    ctx.fill();
    ctx.fillStyle = '#ffd23f'; // faixas e fecho de ouro
    ctx.fillRect(-15, -5, 30, 3);
    ctx.fillRect(-11, -13, 3, 25);
    ctx.fillRect(8, -13, 3, 25);
    ctx.fillRect(-3, -6, 6, 7);
    ctx.restore();
  }

  /** Áreas de perigo: círculo vermelho que enche até explodir, depois poça roxa. */
  /**
   * Chão das zonas da regra especial (Kyoto: corredores dos torii; canal: a água), mais forte com o herói dentro.
   * Os buracos da regra (`gaps`, como as pontes) ficam sem cor.
   */
  drawRuleZones(game) {
    const zones = game.rule?.zones;
    if (!zones) return;
    const { ctx } = this;
    const inside = game.inRuleZone(game.player.x, game.player.y);
    const [r, g, b] = game.rule.tint ?? [255, 106, 44];
    ctx.save();
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${inside ? 0.16 : 0.07})`;
    ctx.beginPath();
    for (const z of [...zones, ...(game.rule.gaps ?? [])]) ctx.rect(z.x - z.w / 2, z.y - z.h / 2, z.w, z.h);
    ctx.fill('evenodd'); // cada buraco fica dentro de uma zona, então o par ímpar some
    ctx.restore();
  }

  drawHazards(game) {
    const { ctx } = this;
    const [hr, hg, hb] = colors.hazard;
    for (const h of game.hazards) {
      if (h.state === 'warning') {
        const t = Math.min(1, h.age / h.delay);
        const blink = 0.5 + 0.5 * Math.sin(h.age * 18);
        ctx.fillStyle = `rgba(${hr}, ${hg}, ${hb}, ${0.1 + 0.12 * t})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, TAU);
        ctx.fill();
        // O miolo cresce até encostar na borda: quando fechar, explode.
        ctx.fillStyle = `rgba(${hr}, ${hg}, ${hb}, ${0.18 + 0.25 * t})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * t, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = `rgba(${hr}, ${hg}, ${hb}, ${0.55 + 0.4 * blink * t})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.state === 'web') {
        this.drawWeb(h.x, h.y, h.radius, Math.min(1, (h.web - h.age) / 0.6));
      } else {
        const fade = Math.min(1, (h.pool - h.age) / 0.6);
        const pulse = 0.5 + 0.5 * Math.sin(h.age * 6);
        const glow = ctx.createRadialGradient(h.x, h.y, h.radius * 0.2, h.x, h.y, h.radius);
        glow.addColorStop(0, `rgba(150, 60, 220, ${0.35 * fade})`);
        glow.addColorStop(1, `rgba(90, 20, 160, ${(0.25 + 0.15 * pulse) * fade})`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = `rgba(200, 120, 255, ${0.6 * fade})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, TAU);
        ctx.stroke();
      }
    }
  }

  /** Teia da Jorōgumo no chão: raios e anéis brancos, que somem no fim. */
  drawWeb(x, y, radius, fade = 1) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = `rgba(230, 225, 255, ${0.1 * fade})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(244, 240, 255, ${0.55 * fade})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    }
    for (const k of [0.35, 0.62, 0.9]) {
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * TAU;
        const px = x + Math.cos(a) * radius * k;
        const py = y + Math.sin(a) * radius * k;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  /** Jorōgumo sem arte renderizada: corpo, oito patas que andam e o kanji. */
  drawSpider(enemy, game) {
    const { ctx } = this;
    const { x, y, radius, def } = enemy;
    const step = Math.sin(game.time * 10);
    ctx.strokeStyle = '#3a1020';
    ctx.lineWidth = Math.max(3, radius * 0.12);
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const k = i % 4;
      const a = side * (0.5 + k * 0.42) + (k % 2 ? step : -step) * 0.12 * side;
      const kx = x + Math.cos(a - Math.PI / 2) * radius * 1.05;
      const ky = y + Math.sin(a - Math.PI / 2) * radius * 1.05 - radius * 0.35;
      const fx = x + Math.cos(a - Math.PI / 2) * radius * 1.7;
      const fy = y + Math.sin(a - Math.PI / 2) * radius * 1.7 + radius * 0.25;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();
    }
    ctx.fillStyle = enemy.hitFlash > 0 ? '#ffffff' : def.color;
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.2, radius * 0.85, radius, 0, 0, TAU); // abdômen
    ctx.fill();
    ctx.fillStyle = enemy.hitFlash > 0 ? '#ffffff' : '#7a1d3f';
    ctx.beginPath();
    ctx.arc(x, y - radius * 0.7, radius * 0.5, 0, TAU); // cabeça
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * radius * 0.18, y - radius * 0.78, radius * 0.08, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(13, 10, 26, 0.8)';
    ctx.font = `700 ${Math.round(radius * 0.8)}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
    ctx.fillText(def.glyph, x, y + radius * 0.3);
  }

  /** Ōmukade sem o modelo renderizado: cabeça virada para o herói e o corpo em gomos que ondulam atrás. */
  drawCentipede(enemy, game) {
    const { ctx } = this;
    const { x, y, radius, def } = enemy;
    const facing = Math.atan2(game.player.y - y, game.player.x - x);
    const back = facing + Math.PI;
    const flash = enemy.hitFlash > 0;
    const segments = 7;
    for (let i = segments; i >= 1; i--) {
      const wave = Math.sin(game.time * 6 - i * 0.9) * radius * 0.35;
      const d = i * radius * 0.78;
      const sx = x + Math.cos(back) * d + Math.cos(back + Math.PI / 2) * wave;
      const sy = y + Math.sin(back) * d + Math.sin(back + Math.PI / 2) * wave;
      const r = radius * (0.62 - i * 0.035);
      ctx.strokeStyle = '#3b1a0c';
      ctx.lineWidth = Math.max(2, radius * 0.08);
      ctx.lineCap = 'round';
      const leg = Math.sin(game.time * 14 + i) * 0.35;
      for (const side of [-1, 1]) {
        const a = back + side * (Math.PI / 2 + leg * side);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a) * r * 1.7, sy + Math.sin(a) * r * 1.7);
        ctx.stroke();
      }
      ctx.fillStyle = flash ? '#ffffff' : i % 2 ? '#8e3d1c' : def.color;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = flash ? '#ffffff' : def.color;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.75, 0, TAU); // cabeça
    ctx.fill();
    ctx.strokeStyle = '#f2d06b';
    ctx.lineWidth = Math.max(2, radius * 0.07);
    for (const side of [-1, 1]) {
      const a = facing + side * 0.45; // presas
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * radius * 0.6, y + Math.sin(a) * radius * 0.6);
      ctx.lineTo(x + Math.cos(facing + side * 0.15) * radius * 1.15, y + Math.sin(facing + side * 0.15) * radius * 1.15);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(13, 10, 26, 0.8)';
    ctx.font = `700 ${Math.round(radius * 0.8)}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
    ctx.fillText(def.glyph, x, y + 1);
  }

  drawEnemies(game) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const enemy of game.enemies) {
      const { x, y, radius, def } = enemy;
      if (enemy.mode === 'emerge') this.drawEmergeWarning(enemy);
      if (enemy.alpha <= 0.02) continue; // Kitsune sumida
      if (enemy.mode === 'warn') this.drawDashWarning(enemy);
      if (enemy.mode === 'aim') this.drawNeckWarning(enemy);
      if (enemy.neckLength > 0) this.drawNeck(enemy);
      ctx.globalAlpha = enemy.alpha;
      const posed = this.beginPose(x, y, hurtPose(enemy.hitFlash, HIT_FLASH, def.boss ? 0.35 : 0.7));
      if (this.sprites.hasYokai(enemy.type)) {
        if (!this.animOffsets.has(enemy)) this.animOffsets.set(enemy, rand(0, 1));
        this.sprites.drawYokai(ctx, enemy.type, {
          x,
          y,
          radius,
          angle: Math.atan2(game.player.y - y, game.player.x - x),
          time: game.time + this.animOffsets.get(enemy),
          flash: enemy.hitFlash > 0 ? 1 : 0,
        });
      } else if (enemy.type === 'jorogumo') {
        this.drawSpider(enemy, game);
      } else if (enemy.type === 'omukade') {
        this.drawCentipede(enemy, game);
      } else {
        ctx.fillStyle = enemy.hitFlash > 0 ? '#ffffff' : def.color;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.fill();

        ctx.fillStyle = 'rgba(13, 10, 26, 0.85)';
        ctx.font = `700 ${Math.round(radius * 1.1)}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
        ctx.fillText(def.glyph, x, y + 1);
      }
      if (posed) ctx.restore();
      ctx.globalAlpha = 1;

      if (def.boss) {
        const w = radius * 2.4;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(x - w / 2, y - radius - 16, w, 6);
        ctx.fillStyle = '#ff5b4a';
        ctx.fillRect(x - w / 2, y - radius - 16, w * Math.max(0, enemy.hp / enemy.maxHp), 6);
      }
    }
  }

  /** Aro de fogo-fátuo onde a Kitsune está materializando: fecha até ela ficar sólida. */
  drawEmergeWarning(enemy) {
    const { ctx } = this;
    const blink = enemy.def.blink;
    const t = 1 - Math.max(0, enemy.timer) / blink.emerge; // 0 → 1
    const radius = enemy.radius * (3.2 - 1.9 * t);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 150, 90, ${0.35 + 0.45 * t})`;
    ctx.fillStyle = `rgba(255, 122, 89, ${0.08 + 0.12 * t})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** Linha tracejada mostrando até onde o pescoço da Rokurokubi vai esticar. */
  drawNeckWarning(enemy) {
    const { ctx } = this;
    const { neck } = enemy.def;
    const t = 1 - Math.max(0, enemy.timer) / neck.warn; // 0 → 1
    ctx.save();
    ctx.strokeStyle = warningColor(0.3 + 0.5 * t);
    ctx.lineWidth = neck.width;
    ctx.lineCap = 'round';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(enemy.x + Math.cos(enemy.dashAngle) * neck.length, enemy.y + Math.sin(enemy.dashAngle) * neck.length);
    ctx.stroke();
    ctx.restore();
  }

  /** Pescoço esticado da Rokurokubi, com a cabeça na ponta. */
  drawNeck(enemy) {
    const { ctx } = this;
    const { neck, color } = enemy.def;
    const tipX = enemy.x + Math.cos(enemy.dashAngle) * enemy.neckLength;
    const tipY = enemy.y + Math.sin(enemy.dashAngle) * enemy.neckLength;
    ctx.save();
    ctx.strokeStyle = '#f3e6ff';
    ctx.lineWidth = neck.width * 0.55;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    // Leve curva, para parecer pescoço e não lança.
    const side = Math.sin(enemy.neckLength * 0.04) * 10;
    const midX = (enemy.x + tipX) / 2 - Math.sin(enemy.dashAngle) * side;
    const midY = (enemy.y + tipY) / 2 + Math.cos(enemy.dashAngle) * side;
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(tipX, tipY, neck.width * 0.75, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1a0d2a';
    ctx.fillRect(tipX - neck.width * 0.75, tipY - neck.width * 0.75, neck.width * 1.5, neck.width * 0.45); // franja
    ctx.restore();
  }

  /** Linha vermelha mostrando por onde o Tengu vai mergulhar. */
  drawDashWarning(enemy) {
    const { ctx } = this;
    const { dash } = enemy.def;
    const length = dash.speed * dash.duration;
    const blink = 0.5 + 0.5 * Math.sin(enemy.timer * 30);
    ctx.save();
    ctx.strokeStyle = warningColor(0.35 + 0.4 * blink);
    ctx.lineWidth = enemy.radius * 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(enemy.x + Math.cos(enemy.dashAngle) * length, enemy.y + Math.sin(enemy.dashAngle) * length);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Sombra escura e anel pulsando nos pés do herói. Nos mapas de neon (Asakusa) o sprite
   * some no meio das luzes; com a base escura e o anel na cor dele, o olho acha o herói na hora.
   */
  drawHeroMarker(x, y, radius, color, time) {
    const { ctx } = this;
    const feetY = y + radius * 0.75;

    ctx.fillStyle = 'rgba(8, 4, 18, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, feetY, radius * 1.35, radius * 0.55, 0, 0, TAU);
    ctx.fill();

    const pulse = (Math.sin(time * 4) + 1) / 2;
    ctx.strokeStyle = hexToRgba(color, 0.55 + pulse * 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, feetY, radius * (1.5 + pulse * 0.15), radius * (0.62 + pulse * 0.06), 0, 0, TAU);
    ctx.stroke();
  }

  drawPlayer(game) {
    const { ctx } = this;
    const { player, hero } = game;
    const { x, y, radius, facing } = player;
    const aura = game.auraColor ?? hero.color; // cor escolhida no Dojo, ou a do herói

    // Sombra e brilho na cor da aura.
    const glow = ctx.createRadialGradient(x, y, radius * 0.5, x, y, radius * 3);
    glow.addColorStop(0, hexToRgba(aura, 0.35));
    glow.addColorStop(1, hexToRgba(aura, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3, 0, TAU);
    ctx.fill();

    this.drawHeroMarker(x, y, radius, aura, game.time);

    // Pisca enquanto está protegido depois de um golpe.
    const blinking = player.invulnerable > 0 && Math.floor(player.invulnerable * 20) % 2 === 0;
    ctx.globalAlpha = blinking ? 0.45 : 1;

    // Skin vestida: carrega a arte dela e, enquanto não chega, desenha o uniforme original.
    const spriteId = game.spriteId && game.spriteId !== hero.id ? game.spriteId : hero.id;
    if (spriteId !== hero.id) this.sprites.load(spriteId);
    const drawId = this.sprites.has(spriteId) ? spriteId : hero.id;
    const emote = game.emote ? EMOTES.list.find((e) => e.id === game.emote.id) : null;
    if (emote) this.sprites.loadEmotes(drawId);
    const posed = this.beginPose(x, y, emote ? null : hurtPose(player.hurtTimer, HURT_TIME));
    if (emote && this.sprites.drawEmote(ctx, drawId, { x, y, row: emote.row, progress: game.emote.t / EMOTES.duration })) {
      // pose desenhada; o ícone sobe depois, junto com o resto
    } else if (this.sprites.has(drawId)) {
      this.sprites.draw(ctx, drawId, {
        x,
        y,
        angle: facing,
        time: game.time,
        speed: Math.hypot(player.vx, player.vy),
        flash: player.hurtTimer > 0 ? 0.85 : 0,
      });
    } else {
      ctx.fillStyle = player.hurtTimer > 0 ? '#ffffff' : hero.color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();

      // Faixa na testa (hachimaki) apontando para onde o herói anda.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, radius + 3, facing - 0.5, facing + 0.5);
      ctx.stroke();

      ctx.fillStyle = '#120c22';
      ctx.font = `800 ${radius + 2}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hero.glyph, x, y + 1);
    }
    if (posed) ctx.restore();
    ctx.globalAlpha = 1;
    if (emote) this.drawEmoteBubble(emote, game.emote.t, x, y);
  }

  /** Aplica a pose de golpe em volta do ponto (x, y). Devolve true se abriu um save() que precisa de restore(). */
  beginPose(x, y, pose) {
    if (!pose || this.calm) return false;
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pose.tilt);
    ctx.scale(pose.scaleX, pose.scaleY);
    ctx.translate(-x, -y);
    return true;
  }

  /** Ícone do emote: pula para fora, sobe devagar sobre a cabeça e some no fim. */
  drawEmoteBubble(emote, t, x, y) {
    const { ctx } = this;
    const k = t / EMOTES.duration;
    const pop = Math.min(1, t / 0.18);
    const scale = 0.4 + 0.6 * (1 - (1 - pop) ** 3) + (pop < 1 ? 0.18 * Math.sin(pop * Math.PI) : 0);
    ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
    const size = EMOTES.iconSize * scale;
    this.sprites.drawEmoteIcon(ctx, emote.icon, x, y - 62 - k * 14, size);
    ctx.globalAlpha = 1;
  }

  /**
   * Barra de vida acima do herói. A parte clara mostra o dano recebido há
   * pouco e encolhe devagar, para dar para ver quanto um golpe tirou.
   */
  drawPlayerHealth(game, dt) {
    const { ctx } = this;
    const { player } = game;
    const ratio = Math.max(0, Math.min(1, player.hp / player.stats.maxHp));

    if (this.healthGame !== game) {
      this.healthGame = game;
      this.healthTrail = ratio;
    }
    // Cura aparece na hora; dano deixa um rastro que alcança a vida em ~1 s.
    this.healthTrail = ratio > this.healthTrail ? ratio : Math.max(ratio, this.healthTrail - dt * 0.9);

    const w = 38;
    const h = 5;
    const x = player.x - w / 2;
    const y = player.y - player.radius - 15;
    const color = ratio > 0.6 ? colors.hpHigh : ratio > 0.3 ? colors.hpMid : colors.hpLow;

    ctx.fillStyle = 'rgba(8, 5, 18, 0.75)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(x, y, w * this.healthTrail, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * ratio, h);
  }

  drawWeapons(game) {
    const { ctx } = this;
    for (const weapon of game.weapons) {
      if ((WEAPONS[weapon.id].kind ?? weapon.id) !== 'kitsunebi' || !weapon.orbs) continue;
      const tint = WEAPONS[weapon.id].color ?? '#78c8ff';
      for (const orb of weapon.orbs) {
        const glow = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, 20);
        glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        glow.addColorStop(0.35, hexToRgba(tint, 0.8));
        glow.addColorStop(1, hexToRgba(tint, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 20, 0, TAU);
        ctx.fill();
      }
    }
  }

  drawProjectiles(game) {
    const { ctx } = this;
    for (const p of game.projectiles) {
      if (p.kind === 'kusari') {
        this.drawKusari(game, p);
        continue;
      }
      if (this.sprites.drawProjectile(ctx, p.sprite ?? p.kind, p.x, p.y, p.spin)) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      if (p.kind === 'shuriken') {
        ctx.fillStyle = '#e6e6f0';
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU;
          ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
          ctx.lineTo(Math.cos(a + TAU / 8) * 3, Math.sin(a + TAU / 8) * 3);
        }
        ctx.fill();
      } else if (p.kind === 'ofuda') {
        // Talismã de papel com a marca vermelha.
        ctx.fillStyle = '#fff4d6';
        ctx.fillRect(-5, -9, 10, 18);
        ctx.fillStyle = '#d63a2e';
        ctx.fillRect(-2, -6, 4, 12);
      }
      ctx.restore();
    }
  }

  /** Corrente do herói até a foice, e a foice girando na ponta. */
  drawKusari(game, p) {
    const { ctx } = this;
    const { player } = game;
    ctx.strokeStyle = p.color ?? 'rgba(214, 220, 235, 0.8)'; // a Corrente de Ryūjin brilha em jade
    ctx.lineWidth = p.color ? 3 : 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    if (this.sprites.drawProjectile(ctx, 'foice', p.x, p.y, p.spin)) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.spin);
    ctx.fillStyle = '#dfe4f2'; // lâmina curva
    ctx.beginPath();
    ctx.arc(0, 0, 15, -0.2, Math.PI * 1.15);
    ctx.arc(0, 2, 9, Math.PI * 1.15, -0.2, true);
    ctx.fill();
    ctx.fillStyle = '#4a3a35'; // cabo e peso
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }

  drawEffects(game, layer) {
    const { ctx } = this;
    for (const e of game.effects) {
      const t = e.life / e.maxLife; // 1 no começo, 0 no fim
      if (layer === 'ground' && e.kind === 'ring') {
        ctx.strokeStyle = hexToRgba(e.color, t);
        ctx.lineWidth = 6 * t + 1;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * (1.1 - t * 0.6), 0, TAU);
        ctx.stroke();
      }
      if (layer !== 'top') continue;
      if (e.kind === 'slash') {
        ctx.strokeStyle = hexToRgba(e.color, t);
        ctx.lineWidth = 10 * t + 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 0.85, e.angle - e.arc / 2, e.angle + e.arc / 2);
        ctx.stroke();
      } else if (e.kind === 'explosion') {
        ctx.fillStyle = hexToRgba(e.color, 0.45 * t);
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * (1.2 - t * 0.4), 0, TAU);
        ctx.fill();
      } else if (e.kind === 'spark') {
        ctx.fillStyle = hexToRgba(e.color, t);
        ctx.fillRect(e.x - 2, e.y - 2, 4, 4);
      } else if (e.kind === 'ultimate') {
        this.drawUltimate(e, t);
      }
    }
  }

  drawUltimate(e, t) {
    const { ctx } = this;
    const grow = 1 - t;
    ctx.strokeStyle = hexToRgba(e.color, t);
    if (e.style === 'daichi') {
      // Uma onda de corte que atravessa a tela.
      const width = e.radius * 3;
      if (!this.sprites.drawEffect(ctx, 'corte', e.x, e.y, width, width * 0.5, 0, Math.min(1, t * 1.6))) {
        ctx.lineWidth = 30 * t;
        ctx.beginPath();
        ctx.moveTo(e.x - e.radius * 1.5, e.y);
        ctx.lineTo(e.x + e.radius * 1.5, e.y);
        ctx.stroke();
      }
    } else if (e.style === 'akari') {
      // Kunai voando para fora do herói, em todas as direções.
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        const d = e.radius * grow;
        const hasSprite = this.sprites.drawProjectile(ctx, 'kunai', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, a + Math.PI / 2, 1.1);
        if (hasSprite) {
          ctx.globalAlpha = 0.35 * t;
          ctx.moveTo(e.x + Math.cos(a) * d * 0.5, e.y + Math.sin(a) * d * 0.5);
          ctx.lineTo(e.x + Math.cos(a) * d * 0.95, e.y + Math.sin(a) * d * 0.95);
        } else {
          ctx.moveTo(e.x + Math.cos(a) * e.radius * grow * 0.3, e.y + Math.sin(a) * e.radius * grow * 0.3);
          ctx.lineTo(e.x + Math.cos(a) * e.radius * grow, e.y + Math.sin(a) * e.radius * grow);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      // Selo mágico que se abre e gira, com círculos de fundo.
      const size = e.radius * 2 * Math.max(0.15, grow);
      if (!this.sprites.drawEffect(ctx, 'selo', e.x, e.y, size, size, grow * 1.6, Math.min(1, t * 2.2))) {
        ctx.lineWidth = 4;
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.radius * grow * (i / 3), 0, TAU);
          ctx.stroke();
        }
      }
    }
  }

  drawTexts(game) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round'; // evita pontas no contorno das letras
    for (const text of game.texts) {
      const alpha = Math.min(1, text.life / text.maxLife + 0.2);
      if (text.big) {
        // Crítico: maior e com contorno escuro para aparecer no meio da confusão.
        ctx.font = '900 19px system-ui, sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = `rgba(20, 10, 0, ${0.8 * alpha})`;
        ctx.strokeText(text.text, text.x, text.y);
      } else {
        // Contorno fino: sem ele o número branco some em cima do neon e dos efeitos claros.
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = `rgba(12, 6, 24, ${0.6 * alpha})`;
        ctx.strokeText(text.text, text.x, text.y);
      }
      ctx.fillStyle = hexToRgba(text.color, alpha);
      ctx.fillText(text.text, text.x, text.y);
    }
  }

  // ---------- Camada de tela ----------

  drawScreenEffects(game) {
    const { ctx, width, height } = this;

    // Borda vermelha quando a vida está baixa.
    const hpRatio = game.player.hp / game.player.stats.maxHp;
    if (hpRatio < 0.3) {
      const vignette = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.3,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.7,
      );
      // Vida baixa e golpe: na cor de dano da paleta (vermelho, ou laranja no modo daltonismo).
      vignette.addColorStop(0, hexToRgba(colors.damage, 0));
      vignette.addColorStop(1, hexToRgba(colors.damage, 0.35 * (1 - hpRatio / 0.3)));
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
    }

    for (const e of game.effects) {
      const t = e.life / e.maxLife;
      if (e.kind === 'hurt') {
        ctx.fillStyle = hexToRgba(colors.damage, 0.22 * t);
        ctx.fillRect(0, 0, width, height);
      }
      if (e.kind === 'ultimate') {
        ctx.fillStyle = hexToRgba(e.color, 0.25 * t);
        ctx.fillRect(0, 0, width, height);
      }
      if (e.kind === 'banner') {
        const alpha = Math.min(1, t * 3);
        ctx.fillStyle = `rgba(0, 0, 0, ${0.45 * alpha})`;
        ctx.fillRect(0, height * 0.3 - 34, width, 68);
        ctx.fillStyle = hexToRgba(e.color, alpha);
        ctx.font = `900 italic ${Math.min(42, width / 14)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(e.text, width / 2, height * 0.3);
      }
    }
  }

  drawJoystick(joystick) {
    if (!joystick) return;
    const { ctx } = this;
    const alpha = joystick.idle ? 0.5 : 1; // o joystick fixo parado fica mais apagado
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.25 * alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joystick.originX, joystick.originY, joystick.radius, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 * alpha})`;
    ctx.beginPath();
    ctx.arc(joystick.knobX, joystick.knobY, 22, 0, TAU);
    ctx.fill();
  }
}

/** Número pseudoaleatório estável para cada bloco do mapa. */
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function hexToRgba(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

/** Linha de aviso de golpe (mergulho do Tengu, pescoço da Rokurokubi), na cor de perigo da paleta. */
export function warningColor(alpha) {
  const [r, g, b] = colors.hazard;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
