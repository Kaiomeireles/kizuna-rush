// Carrega e desenha os sprites dos heróis. Não conhece regras do jogo.
// Se a arte de um herói não existe ou falha ao carregar, `has` devolve false
// e o renderer usa o desenho de círculo de sempre.

import { ABILITY_ART, CHEST, EMOTES, PROPS, SPRITES, WEAPON_ART, YOKAI_SPRITES } from './config.js';

const TAU = Math.PI * 2;

/** Linha do arquivo para um ângulo em radianos (0 = leste, sentido horário). */
export function directionIndex(angle, directions = SPRITES.directions) {
  const step = TAU / directions;
  const index = Math.round((((angle % TAU) + TAU) % TAU) / step);
  return index % directions;
}

/** Coluna do arquivo para o tempo atual, repetindo a animação em laço. */
export function frameIndex(time, { frames, fps }) {
  return Math.floor(time * fps) % frames;
}

/** Animação que o herói deve tocar dada a velocidade atual. */
export function animationFor(speed) {
  return speed > SPRITES.runSpeed ? 'run' : 'idle';
}

/** Lado do quadro na tela para um yokai, ou null se ele não tem arte configurada. */
export function yokaiDrawSize(type, radius) {
  const scale = YOKAI_SPRITES.scale[type];
  return scale ? radius * scale : null;
}

export class SpriteLibrary {
  constructor() {
    this.sheets = new Map(); // "herói/animação" -> { image, ok }
    this.flash = null; // canvas auxiliar para o clarão de dano
  }

  /** Começa a carregar todas as animações de um herói. */
  load(heroId) {
    for (const name of Object.keys(SPRITES.animations)) {
      const key = `${heroId}/${name}`;
      if (this.sheets.has(key)) continue;
      const sheet = { image: new Image(), ok: false };
      sheet.image.onload = () => {
        sheet.ok = true;
      };
      sheet.image.onerror = () => {
        console.warn(`Sprite não encontrado: ${SPRITES.path}/${key}.png`);
      };
      // relativo a este arquivo, para funcionar também em /tools/sprites.html
      sheet.image.src = new URL(`../${SPRITES.path}/${key}.png`, import.meta.url).href;
      this.sheets.set(key, sheet);
    }
  }

  /** Carrega a folha de emotes do herói (ou da skin) e os ícones dos balões. Sem arquivo, o herói só mostra o ícone. */
  loadEmotes(spriteId) {
    const sheetKey = `${spriteId}/emotes`;
    if (!this.sheets.has(sheetKey)) {
      const sheet = { image: new Image(), ok: false };
      sheet.image.onload = () => {
        sheet.ok = true;
      };
      sheet.image.src = new URL(`../${SPRITES.path}/${spriteId}/emotes.png`, import.meta.url).href;
      this.sheets.set(sheetKey, sheet);
    }
    for (const { icon } of EMOTES.list) {
      const key = `emote/${icon}`;
      if (this.sheets.has(key)) continue;
      const sheet = { image: new Image(), ok: false };
      sheet.image.onload = () => {
        sheet.ok = true;
      };
      sheet.image.src = new URL(`../${EMOTES.path}/${icon}.png`, import.meta.url).href;
      this.sheets.set(key, sheet);
    }
  }

  /** Desenha o quadro do emote (de frente), com os pés no mesmo lugar do herói. Devolve false se a arte ainda não chegou. */
  drawEmote(ctx, spriteId, { x, y, row, progress }) {
    const sheet = this.sheets.get(`${spriteId}/emotes`);
    if (!sheet?.ok) return false;
    const size = sheet.image.naturalWidth / EMOTES.frames;
    const col = Math.min(EMOTES.frames - 1, Math.floor(progress * EMOTES.frames));
    const out = (SPRITES.drawSize * size) / SPRITES.frameSize;
    ctx.drawImage(sheet.image, col * size, row * size, size, size, x - out / 2, y + SPRITES.groundOffset - out * SPRITES.feetAt, out, out);
    return true;
  }

  /** Ícone do balão, centrado em (x, y). */
  drawEmoteIcon(ctx, icon, x, y, size) {
    const sheet = this.sheets.get(`emote/${icon}`);
    if (!sheet?.ok) return false;
    ctx.drawImage(sheet.image, x - size / 2, y - size / 2, size, size);
    return true;
  }

  /** Carrega a arte de todos os heróis marcados como prontos. */
  loadAll() {
    for (const id of SPRITES.heroes) this.load(id);
  }

  /** True quando todas as animações do herói estão carregadas. */
  has(heroId) {
    return Object.keys(SPRITES.animations).every((name) => this.sheets.get(`${heroId}/${name}`)?.ok);
  }

  /** Começa a carregar a arte de todos os yokais configurados. */
  loadYokai() {
    for (const id of Object.keys(YOKAI_SPRITES.scale)) {
      const key = `yokai/${id}`;
      if (this.sheets.has(key) || YOKAI_SPRITES.pending?.includes(id)) continue;
      const sheet = { image: new Image(), ok: false };
      sheet.image.onload = () => {
        sheet.ok = true;
      };
      // Sem arquivo é normal: o yokai fica com o círculo.
      sheet.image.src = new URL(`../${YOKAI_SPRITES.path}/${id}/move.png`, import.meta.url).href;
      this.sheets.set(key, sheet);
    }
  }

  /** Começa a carregar as peças de cenário. Sem o arquivo, a peça é desenhada com formas simples. */
  loadProps() {
    for (const name of Object.keys(PROPS.size)) {
      const key = `prop/${name}`;
      if (this.sheets.has(key)) continue;
      const sheet = { image: new Image(), ok: false };
      sheet.image.onload = () => {
        sheet.ok = true;
      };
      sheet.image.src = new URL(`../${PROPS.path}/${name}.png`, import.meta.url).href;
      this.sheets.set(key, sheet);
    }
  }

  /** Desenha a peça com a base em (x, y). Devolve false se a arte ainda não existe. */
  drawProp(ctx, name, x, y, scale = 1) {
    const sheet = this.sheets.get(`prop/${name}`);
    if (!sheet?.ok) return false;
    const out = PROPS.size[name] * scale;
    ctx.drawImage(sheet.image, 0, 0, PROPS.frameSize, PROPS.frameSize, x - out / 2, y - out * PROPS.baseAt, out, out);
    return true;
  }

  /** Começa a carregar os projéteis das armas (shuriken, ofuda, foice, kunai). */
  loadProjectiles() {
    for (const name of Object.keys(WEAPON_ART.size)) {
      const key = `proj/${name}`;
      if (this.sheets.has(key)) continue;
      const sheet = { image: new Image(), ok: false };
      sheet.image.onload = () => {
        sheet.ok = true;
      };
      sheet.image.src = new URL(`../${WEAPON_ART.projectilePath}/${name}.png`, import.meta.url).href;
      this.sheets.set(key, sheet);
    }
  }

  /** Desenha o projétil girado em `angle`, centrado em (x, y). Devolve false se a arte ainda não existe. */
  drawProjectile(ctx, name, x, y, angle = 0, scale = 1) {
    const sheet = this.sheets.get(`proj/${name}`);
    if (!sheet?.ok) return false;
    const out = WEAPON_ART.size[name] * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(sheet.image, -out / 2, -out / 2, out, out);
    ctx.restore();
    return true;
  }

  /** Começa a carregar os efeitos dos especiais (onda do Corte do Horizonte e selo da Yumi). */
  loadEffects() {
    for (const name of ABILITY_ART.effects) {
      const key = `fx/${name}`;
      if (this.sheets.has(key)) continue;
      const sheet = { image: new Image(), ok: false };
      sheet.image.onload = () => {
        sheet.ok = true;
      };
      sheet.image.src = new URL(`../${ABILITY_ART.effectPath}/${name}.png`, import.meta.url).href;
      this.sheets.set(key, sheet);
    }
  }

  /** Desenha um efeito centrado em (x, y), com `width` x `height`, girado e com transparência. */
  drawEffect(ctx, name, x, y, width, height, angle = 0, alpha = 1) {
    const sheet = this.sheets.get(`fx/${name}`);
    if (!sheet?.ok) return false;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(sheet.image, -width / 2, -height / 2, width, height);
    ctx.restore();
    return true;
  }

  /** Começa a carregar a arte do baú dourado. */
  loadChest() {
    if (this.sheets.has('item/bau')) return;
    const sheet = { image: new Image(), ok: false };
    sheet.image.onload = () => {
      sheet.ok = true;
    };
    sheet.image.src = new URL(`../${CHEST.art}`, import.meta.url).href;
    this.sheets.set('item/bau', sheet);
  }

  /** Desenha o baú com os pés em (x, y). Devolve false se a arte ainda não existe. */
  drawChest(ctx, x, y) {
    const sheet = this.sheets.get('item/bau');
    if (!sheet?.ok) return false;
    const out = CHEST.artSize;
    ctx.drawImage(sheet.image, x - out / 2, y - out * 0.62, out, out);
    return true;
  }

  hasYokai(id) {
    return Boolean(this.sheets.get(`yokai/${id}`)?.ok);
  }

  /** Desenha um yokai olhando para `angle`, centrado em (x, y). `flash` (0 a 1) clareia ao tomar dano. */
  drawYokai(ctx, id, { x, y, radius, angle, time, flash = 0 }) {
    const sheet = this.sheets.get(`yokai/${id}`);
    const size = SPRITES.frameSize;
    const col = frameIndex(time, YOKAI_SPRITES.animation);
    const row = directionIndex(angle);
    const out = yokaiDrawSize(id, radius);
    const dx = x - out / 2;
    const dy = y + radius * YOKAI_SPRITES.groundOffset - out * SPRITES.feetAt;
    ctx.drawImage(sheet.image, col * size, row * size, size, size, dx, dy, out, out);
    if (flash > 0) this.drawFlash(ctx, sheet.image, col * size, row * size, dx, dy, out, flash, size);
  }

  /**
   * Desenha um quadro com os pés logo abaixo de (x, y), o centro do herói. `flash` (0 a 1) clareia o desenho
   * inteiro, usado quando o herói toma dano.
   */
  draw(ctx, heroId, { x, y, angle, time, speed, flash = 0 }) {
    const name = animationFor(speed);
    const sheet = this.sheets.get(`${heroId}/${name}`);
    // Skins épicas e lendárias vêm em quadro maior (o herói segue do mesmo tamanho): o lado sai da largura do arquivo.
    const size = sheet.image.naturalWidth / SPRITES.animations[name].frames;
    const col = frameIndex(time, SPRITES.animations[name]);
    const row = directionIndex(angle);
    const out = (SPRITES.drawSize * size) / SPRITES.frameSize;
    const dx = x - out / 2;
    const dy = y + SPRITES.groundOffset - out * SPRITES.feetAt;

    ctx.drawImage(sheet.image, col * size, row * size, size, size, dx, dy, out, out);
    if (flash > 0) this.drawFlash(ctx, sheet.image, col * size, row * size, dx, dy, out, flash);
  }

  /** Cópia branca do quadro por cima, só onde o quadro tem pixels. */
  drawFlash(ctx, image, sx, sy, dx, dy, out, amount, size = SPRITES.frameSize) {
    if (!this.flash) this.flash = document.createElement('canvas');
    if (this.flash.width !== size) {
      this.flash.width = size;
      this.flash.height = size;
    }
    const fctx = this.flash.getContext('2d');
    fctx.clearRect(0, 0, size, size);
    fctx.globalCompositeOperation = 'source-over';
    fctx.drawImage(image, sx, sy, size, size, 0, 0, size, size);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, size, size);
    const previous = ctx.globalAlpha;
    ctx.globalAlpha = previous * amount;
    ctx.drawImage(this.flash, 0, 0, size, size, dx, dy, out, out);
    ctx.globalAlpha = previous;
  }
}
