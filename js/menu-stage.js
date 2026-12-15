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

/**
 * Folha de sprites de cada tipo: arquivo, tamanho do quadro e animação.
 * Os heróis usam `menu.webp`, uma versão grande (288 px, 4 quadros parados x 8 direções) feita só para o menu:
 * esticar o sprite de 128 px do jogo ficava borrado. Os yokais usam o mesmo sprite do jogo.
 */
const SHEETS = {
  hero: {
    file: (id) => `${SPRITES.path}/${id}/menu.webp`,
    size: 288,
    anim: { frames: 4, fps: 6 },
  },
  yokai: {
    file: (id) => `${YOKAI_SPRITES.path}/${id}/move.png`,
    size: SPRITES.frameSize,
    anim: YOKAI_SPRITES.animation,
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
   * `kind` 'hero' ou 'yokai', `id` do personagem, `crop` [x, y, largura, altura] dentro do quadro, de 0 a 1 (opcional),
   * `follow` faz o personagem olhar para o ponteiro, `dir` é a direção fixa (padrão 1, sudeste).
   */
  add({ canvas, kind = 'hero', id, crop = null, follow = false, dir = 1 }) {
    const item = { canvas, kind, id, crop, follow, dir, shown: '' };
    this.items.add(item);
    this.start();
    return item;
  }

  /** Esvazia o palco, para os cards serem refeitos. */
  clear() {
    this.items.clear();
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
    const img = loadImage(sheet.file(item.id));
    if (!img.complete || !img.naturalWidth) return;
    const { frames, fps } = sheet.anim;
    const frame = Math.floor(((now - this.start0) / 1000) * fps) % frames;
    let dir = item.dir;
    if (item.follow && this.pointer) {
      const rect = item.canvas.getBoundingClientRect();
      dir = directionOf(this.pointer.x - (rect.left + rect.width / 2), this.pointer.y - (rect.top + rect.height * 0.55));
    }
    // Só redesenha quando o quadro da animação ou a direção mudam: parado, não gasta nada.
    const shown = `${frame}:${dir}`;
    if (item.shown === shown) return;
    item.shown = shown;
    const size = img.naturalWidth / frames; // o quadro pode ser maior nas skins épicas e lendárias
    // Quadro maior (skins épicas e lendárias, zoom z): um recorte pensado para o quadro normal vira o miolo do quadro grande.
    const z = Math.max(1, size / sheet.size);
    const [fx, fy, fw, fh] = item.crop ?? [0, 0, 1, 1];
    const [cx, cy, cw, ch] = item.crop
      ? [0.5 - 0.5 / z + fx / z, 0.85 - 0.85 / z + fy / z, fw / z, fh / z].map((v) => v * size)
      : [0, 0, size, size];
    const ctx = item.canvas.getContext('2d');
    ctx.clearRect(0, 0, item.canvas.width, item.canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, frame * size + cx, dir * size + cy, cw, ch, 0, 0, item.canvas.width, item.canvas.height);
  }
}
