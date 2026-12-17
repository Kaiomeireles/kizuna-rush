// Controles: teclado no computador e um joystick virtual no celular.
// O joystick aparece onde o dedo toca e segue o arraste. Com o joystick fixo
// (opção do menu), ele fica parado no canto de baixo à esquerda.

const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const JOYSTICK_RADIUS = 60;
const FIXED_MARGIN_X = 36; // distância do joystick fixo até a borda esquerda
const FIXED_MARGIN_Y = 64; // e até a borda de baixo (acima da barra de vida)
const EMOTE_KEYS = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'];

export class Input {
  constructor(canvas) {
    this.pressed = new Set();
    this.joystick = { active: false, pointerId: null, originX: 0, originY: 0, x: 0, y: 0 };
    this.fixed = false; // joystick fixo no canto, em vez de aparecer onde o dedo toca
    this.onUltimate = () => {};
    this.onPause = () => {};
    this.onEmote = () => {}; // recebe o código da tecla (KeyZ, KeyX...)

    window.addEventListener('keydown', (event) => this.handleKeyDown(event));
    window.addEventListener('keyup', (event) => this.pressed.delete(event.code));
    window.addEventListener('blur', () => this.reset());

    canvas.addEventListener('pointerdown', (event) => this.handlePointerDown(event));
    window.addEventListener('pointermove', (event) => this.handlePointerMove(event));
    window.addEventListener('pointerup', (event) => this.handlePointerUp(event));
    window.addEventListener('pointercancel', (event) => this.handlePointerUp(event));
  }

  handleKeyDown(event) {
    if (event.target instanceof HTMLInputElement) return;
    if (event.code in MOVE_KEYS) event.preventDefault();
    if (event.code === 'Space' && !event.repeat) {
      event.preventDefault();
      this.onUltimate();
    }
    if (EMOTE_KEYS.includes(event.code) && !event.repeat) this.onEmote(event.code);
    if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) this.onPause();
    this.pressed.add(event.code);
  }

  /** Centro do joystick fixo, no canto de baixo à esquerda da tela. */
  fixedOrigin() {
    return { x: JOYSTICK_RADIUS + FIXED_MARGIN_X, y: window.innerHeight - JOYSTICK_RADIUS - FIXED_MARGIN_Y };
  }

  handlePointerDown(event) {
    if (this.joystick.active) return;
    // Fixo: só a metade esquerda da tela comanda o joystick; o centro fica sempre no canto.
    if (this.fixed && event.clientX > window.innerWidth / 2) return;
    const origin = this.fixed ? this.fixedOrigin() : { x: event.clientX, y: event.clientY };
    Object.assign(this.joystick, {
      active: true,
      pointerId: event.pointerId,
      originX: origin.x,
      originY: origin.y,
      x: event.clientX,
      y: event.clientY,
    });
  }

  handlePointerMove(event) {
    if (!this.joystick.active || event.pointerId !== this.joystick.pointerId) return;
    this.joystick.x = event.clientX;
    this.joystick.y = event.clientY;
  }

  handlePointerUp(event) {
    if (event.pointerId === this.joystick.pointerId) this.joystick.active = false;
  }

  reset() {
    this.pressed.clear();
    this.joystick.active = false;
  }

  /** Direção de movimento normalizada, com módulo entre 0 e 1. */
  get direction() {
    let x = 0;
    let y = 0;
    for (const code of this.pressed) {
      const move = MOVE_KEYS[code];
      if (move) {
        x += move[0];
        y += move[1];
      }
    }

    if (this.joystick.active) {
      const dx = this.joystick.x - this.joystick.originX;
      const dy = this.joystick.y - this.joystick.originY;
      const length = Math.hypot(dx, dy);
      if (length > 6) {
        const strength = Math.min(1, length / JOYSTICK_RADIUS);
        x += (dx / length) * strength;
        y += (dy / length) * strength;
      }
    }

    const length = Math.hypot(x, y);
    if (length > 1) return { x: x / length, y: y / length };
    return { x, y };
  }

  /** Dados para desenhar o joystick na tela (ou null se não estiver em uso). */
  get joystickVisual() {
    if (!this.joystick.active && this.fixed) {
      // Parado no canto, mais apagado, para o jogador saber onde ele está.
      const { x, y } = this.fixedOrigin();
      return { originX: x, originY: y, knobX: x, knobY: y, radius: JOYSTICK_RADIUS, idle: true };
    }
    if (!this.joystick.active) return null;
    const { originX, originY, x, y } = this.joystick;
    const dx = x - originX;
    const dy = y - originY;
    const length = Math.hypot(dx, dy) || 1;
    const reach = Math.min(length, JOYSTICK_RADIUS);
    return {
      originX,
      originY,
      knobX: originX + (dx / length) * reach,
      knobY: originY + (dy / length) * reach,
      radius: JOYSTICK_RADIUS,
    };
  }
}
