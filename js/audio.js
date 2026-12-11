// Som do jogo, gerado por código com a Web Audio API: nenhum arquivo de áudio.
// O navegador só libera o som depois de um toque ou tecla do jogador, então
// o AudioContext nasce em unlock(), chamado no primeiro gesto.

const MASTER_VOLUME = 0.7;
const SFX_VOLUME = 0.9;

// Escala hirajoshi (típica do koto): dá o clima japonês às notas.
// Semitons a partir da nota base.
export const HIRAJOSHI = [0, 2, 3, 7, 8];

/** Frequência de uma nota da escala: grau 0 é a base; passa de 4 sobe a oitava. */
export const scaleNote = (root, degree) => {
  const octave = Math.floor(degree / HIRAJOSHI.length);
  const semitone = HIRAJOSHI[((degree % HIRAJOSHI.length) + HIRAJOSHI.length) % HIRAJOSHI.length];
  return root * 2 ** (octave + semitone / 12);
};

// Tempo mínimo (em segundos) entre dois sons iguais, para a horda não virar ruído.
const COOLDOWNS = {
  hit: 0.045,
  kill: 0.05,
  xp: 0.03,
  warn: 0.25,
  burst: 0.12,
  shuriken: 0.05,
  hurt: 0.15,
  explode: 0.08,
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastPlayed = {};
    this.xpChain = 0;
    this.lastXp = 0;
  }

  /** Cria o AudioContext (precisa vir de um gesto do jogador). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    this.ctx = new Context();

    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : MASTER_VOLUME;
    // O compressor segura os picos quando muitos sons tocam juntos.
    const compressor = this.ctx.createDynamicsCompressor();
    this.master.connect(compressor).connect(this.ctx.destination);

    this.sfx = this.ctx.createGain();
    this.sfx.gain.value = SFX_VOLUME;
    this.sfx.connect(this.master);

    // Um segundo de ruído branco, reaproveitado por todos os efeitos.
    const length = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, this.ctx.currentTime, 0.03);
  }

  /** Pausa o som junto com o jogo e volta quando o jogo volta. */
  suspend() {
    this.ctx?.suspend();
  }

  resume() {
    this.ctx?.resume();
  }

  // ---------------------------------------------------------------
  // Blocos de som
  // ---------------------------------------------------------------

  /**
   * Nota simples com envelope de volume. `to` faz a frequência deslizar
   * (queda para pancadas, subida para brilhos).
   */
  tone({ freq, to = freq, type = 'sine', duration = 0.15, volume = 0.2, delay = 0, attack = 0.005, out = this.sfx }) {
    const { ctx } = this;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** Rajada de ruído filtrado: vento, corte, estouro. */
  noise({ from = 1000, to = from, type = 'bandpass', q = 1, duration = 0.15, volume = 0.2, delay = 0, out = this.sfx }) {
    const { ctx } = this;
    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, start);
    if (to !== from) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(out);
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration + 0.02);
  }

  /** Tambor taiko: pancada grave que cai de tom, com um estalo de pele. */
  drum({ volume = 0.5, pitch = 150, delay = 0, out = this.sfx } = {}) {
    this.tone({ freq: pitch, to: pitch * 0.3, duration: 0.32, volume, delay, type: 'sine', out });
    this.noise({ from: 900, to: 200, type: 'lowpass', duration: 0.08, volume: volume * 0.6, delay, out });
  }

  // ---------------------------------------------------------------
  // Efeitos do jogo
  // ---------------------------------------------------------------

  /** Toca o efeito `name`. `value` (0 a 1) é usado por alguns, como a distância. */
  play(name, value = 1) {
    if (!this.ctx || this.muted) return;
    const effect = EFFECTS[name];
    if (!effect) return;

    const now = this.ctx.currentTime;
    const cooldown = COOLDOWNS[name] ?? 0;
    if (cooldown && now - (this.lastPlayed[name] ?? -1) < cooldown) return;
    this.lastPlayed[name] = now;

    effect(this, value);
  }
}

// Cada efeito recebe o motor e faz seus blocos de som.
const EFFECTS = {
  click: (a) => a.tone({ freq: 880, to: 1320, duration: 0.07, volume: 0.12, type: 'triangle' }),

  shuriken: (a) => a.noise({ from: 2500, to: 7000, q: 3, duration: 0.07, volume: 0.07 }),

  katana: (a) => {
    a.noise({ from: 5000, to: 600, q: 1.5, duration: 0.2, volume: 0.22 });
    a.tone({ freq: 700, to: 250, type: 'sawtooth', duration: 0.12, volume: 0.05 });
  },

  ofuda: (a) => a.tone({ freq: 500, to: 900, type: 'triangle', duration: 0.1, volume: 0.08 }),

  explode: (a) => {
    a.noise({ from: 1500, to: 120, type: 'lowpass', duration: 0.3, volume: 0.25 });
    a.tone({ freq: 140, to: 45, duration: 0.3, volume: 0.25 });
  },

  taiko: (a) => a.drum({ volume: 0.55 }),

  hit: (a) => a.tone({ freq: 240, to: 110, type: 'square', duration: 0.05, volume: 0.045 }),

  kill: (a) => a.tone({ freq: 520, to: 180, type: 'triangle', duration: 0.09, volume: 0.1 }),

  // Orbes seguidos sobem de tom, como uma escadinha.
  xp: (a) => {
    const now = a.ctx.currentTime;
    a.xpChain = now - a.lastXp < 0.35 ? Math.min(a.xpChain + 1, 12) : 0;
    a.lastXp = now;
    a.tone({ freq: scaleNote(660, a.xpChain), duration: 0.12, volume: 0.07, type: 'sine' });
  },

  coin: (a) => {
    a.tone({ freq: 1318, duration: 0.07, volume: 0.1, type: 'square' });
    a.tone({ freq: 1760, duration: 0.18, volume: 0.1, type: 'square', delay: 0.07 });
  },

  heal: (a) => {
    a.tone({ freq: 440, to: 660, duration: 0.25, volume: 0.14, type: 'sine' });
    a.tone({ freq: 660, to: 990, duration: 0.3, volume: 0.1, type: 'sine', delay: 0.1 });
  },

  hurt: (a) => {
    a.tone({ freq: 180, to: 55, type: 'sawtooth', duration: 0.22, volume: 0.2 });
    a.noise({ from: 700, to: 150, type: 'lowpass', duration: 0.15, volume: 0.15 });
  },

  levelup: (a) => {
    [0, 1, 2, 3, 5].forEach((degree, i) => {
      a.tone({ freq: scaleNote(523, degree), duration: 0.35, volume: 0.13, type: 'triangle', delay: i * 0.075 });
      a.tone({ freq: scaleNote(523, degree) * 2, duration: 0.25, volume: 0.04, type: 'sine', delay: i * 0.075 });
    });
  },

  // Aviso de área de perigo: um "tic" baixo para não cansar quando há várias.
  warn: (a) => a.tone({ freq: 440, to: 330, type: 'square', duration: 0.07, volume: 0.045 }),

  burst: (a) => {
    a.tone({ freq: 110, to: 38, duration: 0.3, volume: 0.28 });
    a.noise({ from: 1200, to: 100, type: 'lowpass', duration: 0.25, volume: 0.2 });
  },

  // Cerco: trompa grave.
  horn: (a) => {
    a.tone({ freq: 98, to: 110, type: 'sawtooth', duration: 0.9, volume: 0.13, attack: 0.15 });
    a.tone({ freq: 147, to: 165, type: 'sawtooth', duration: 0.9, volume: 0.07, attack: 0.15 });
  },

  // Chefe: gongo longo com duas batidas de taiko.
  boss: (a) => {
    a.tone({ freq: 82, duration: 2.2, volume: 0.28, attack: 0.02 });
    a.tone({ freq: 123, duration: 1.8, volume: 0.15, attack: 0.02 });
    a.tone({ freq: 247, to: 240, duration: 1.4, volume: 0.06, type: 'triangle', attack: 0.02 });
    a.noise({ from: 3000, to: 300, duration: 0.5, volume: 0.1 });
    a.drum({ volume: 0.5, pitch: 120, delay: 0.1 });
    a.drum({ volume: 0.5, pitch: 120, delay: 0.5 });
  },

  bossdown: (a) => {
    a.drum({ volume: 0.55, pitch: 130 });
    a.drum({ volume: 0.55, pitch: 110, delay: 0.18 });
    [0, 2, 4, 5, 7].forEach((degree, i) => {
      a.tone({ freq: scaleNote(392, degree), duration: 0.5, volume: 0.12, type: 'triangle', delay: 0.4 + i * 0.09 });
    });
  },

  ultimate: (a) => {
    a.noise({ from: 200, to: 6000, type: 'bandpass', q: 0.8, duration: 0.5, volume: 0.25 });
    a.tone({ freq: 90, to: 400, type: 'sawtooth', duration: 0.5, volume: 0.15 });
    a.drum({ volume: 0.7, pitch: 160, delay: 0.45 });
    a.drum({ volume: 0.5, pitch: 100, delay: 0.62 });
  },

  victory: (a) => {
    [0, 2, 3, 5, 7, 8].forEach((degree, i) => {
      a.tone({ freq: scaleNote(392, degree), duration: 0.6, volume: 0.15, type: 'triangle', delay: i * 0.13 });
    });
    a.drum({ volume: 0.5, delay: 0 });
    a.drum({ volume: 0.5, delay: 0.52 });
  },

  gameover: (a) => {
    [7, 5, 3, 0].forEach((degree, i) => {
      a.tone({ freq: scaleNote(330, degree - 5), duration: 0.7, volume: 0.15, type: 'triangle', delay: i * 0.22 });
    });
    a.drum({ volume: 0.5, pitch: 90, delay: 0.9 });
  },
};

export const audio = new AudioEngine();
