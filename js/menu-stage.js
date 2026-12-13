// Palco animado dos menus: desenha os sprites dos heróis e dos yokais (os mesmos do jogo) em canvases
// do menu e da enciclopédia. O herói grande do menu vira para onde o mouse (ou o dedo) está.

import { SPRITES, YOKAI_SPRITES } from './config.js';

const images = new Map();

function loadImage(src) {
  if (!images.has(src)) {
    const img = new Image();
    img.src = src;
    images.set(src, img);
  }
  return images.get(src);
}

/** Direção (0 a 7, como nos sprites: leste, sudeste, sul...) de um vetor na tela. */
export function directionOf(dx, dy, directions = 8) {
  const step = (Math.PI * 2) / directions;
  return ((Math.round(Math.atan2(dy, dx) / step) % directions) + directions) % directions;
}

/** Folha de sprites de cada tipo: arquivo, quadros por animação e tamanho do quadro. */
const SHEETS = {
  hero: {
    file: (id, anim) => `${SPRITES.path}/${id}/${anim}.png`,
    size: SPRITES.frameSize,
    anims: SPRITES.animations,
  },
  yokai: {
    file: (id) => `${YOKAI_SPRITES.path}/${id}/move.png`,
    size: SPRITES.frameSize,
    anims: { idle: YOKAI_SPRITES.animation, run: YOKAI_SPRITES.animation },
  },
};

export class MenuStage {
  constructor() {
    this.items = new Set();
    this.frameId = 0;
    this.pointer = null;
    this.start0 = performance.now();
    window.addEventListener('pointermove', (event) => {
      this.pointer = { x: event.clientX, y: event.clientY };
    });
  }

  /**
   * Registra um canvas animado.
   * `kind` 'hero' ou 'yokai', `id` do personagem, `crop` [x, y, largura, altura] dentro do quadro (opcional),
   * `follow` faz o personagem olhar para o ponteiro, `dir` é a direção fixa (padrão 1, sudeste).
   */
  add({ canvas, kind = 'hero', id, crop = null, follow = false, dir = 1 }) {
    const item = { canvas, kind, id, crop, follow, dir, runUntil: 0 };
    this.items.add(item);
    this.start();
    return item;
  }

  /** Esvazia o palco, para os cards serem refeitos. */
  clear() {
    this.items.clear();
  }

  /** O herói do palco principal entra correndo e depois fica parado. */
  entrance(item, milliseconds = 900) {
    item.runUntil = performance.now() + milliseconds;
  }

  start() {
    if (!this.frameId) this.frameId = requestAnimationFrame((now) => this.tick(now));
  }

  stop() {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  tick(now) {
    this.frameId = 0;
    let visible = 0;
    for (const item of this.items) {
      // Canvas escondido (outra tela aberta) não gasta desenho.
      if (!item.canvas.isConnected || item.canvas.offsetParent === null) continue;
      visible++;
      this.draw(item, now);
    }
    if (visible > 0) this.frameId = requestAnimationFrame((time) => this.tick(time));
  }

  draw(item, now) {
    const sheet = SHEETS[item.kind];
    const running = now < item.runUntil;
    const anim = running ? 'run' : 'idle';
    const img = loadImage(sheet.file(item.id, anim));
    if (!img.complete || !img.naturalWidth) return;
    const { frames, fps } = sheet.anims[anim];
    const frame = Math.floor(((now - this.start0) / 1000) * fps) % frames;
    let dir = item.dir;
    if (item.follow && this.pointer) {
      const rect = item.canvas.getBoundingClientRect();
      dir = directionOf(this.pointer.x - (rect.left + rect.width / 2), this.pointer.y - (rect.top + rect.height * 0.55));
    }
    const size = sheet.size;
    const [cx, cy, cw, ch] = item.crop ?? [0, 0, size, size];
    const ctx = item.canvas.getContext('2d');
    ctx.clearRect(0, 0, item.canvas.width, item.canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, frame * size + cx, dir * size + cy, cw, ch, 0, 0, item.canvas.width, item.canvas.height);
  }
}
