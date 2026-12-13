// Som do jogo, gerado por código com a Web Audio API: nenhum arquivo de áudio.
// O navegador só libera o som depois de um toque ou tecla do jogador, então
// o AudioContext nasce em unlock(), chamado no primeiro gesto.

const MASTER_VOLUME = 0.7;
const SFX_VOLUME = 0.9;
const MUSIC_VOLUME = 0.38;

// Música: o agendador olha um pouco à frente e marca as notas no relógio do
// áudio, que é muito mais preciso que setTimeout.
const SCHEDULE_AHEAD = 0.35; // segundos
const SCHEDULE_EVERY = 100; // milissegundos
const BASE_NOTE = 220; // lá, base da escala
const BASS_PATTERN = [0, 0, 2, 1];
const MUSIC = {
  menu: { bpm: 74, pluck: 0.3, drums: false, bass: false },
  battle: { bpm: [92, 132], pluck: [0.35, 0.8], drums: true, bass: true },
};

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
  whoosh: 0.2,
  kusari: 0.1,
  hurt: 0.15,
  healsmall: 0.06,
  explode: 0.08,
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastPlayed = {};
    this.xpChain = 0;
    this.lastXp = 0;
    this.musicMode = null; // 'menu' | 'battle' | null
    this.intensity = 0; // 0 a 1, sobe com a partida
    this.musicTimer = null;
    this.step = 0;
    this.nextStepTime = 0;
    this.degree = 4;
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
    this.music = this.ctx.createGain();
    this.music.gain.value = MUSIC_VOLUME;
    this.music.connect(this.master);

    // Um segundo de ruído branco, reaproveitado por todos os efeitos.
    const length = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    if (this.musicMode) this.beginMusic();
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
  // Música
  // ---------------------------------------------------------------

  /** Começa a trilha: 'menu' (calma) ou 'battle' (taiko, baixo e koto). */
  startMusic(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.step = 0;
    if (this.ctx) this.beginMusic();
  }

  stopMusic() {
    this.musicMode = null;
    clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  /** Quanto mais perto do fim da partida, mais rápida e cheia a trilha. */
  setIntensity(value) {
    this.intensity = Math.max(0, Math.min(1, value));
  }

  beginMusic() {
    clearInterval(this.musicTimer);
    this.nextStepTime = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => this.scheduleMusic(), SCHEDULE_EVERY);
  }

  /** Valor da trilha de batalha que cresce com a intensidade. */
  tune(setting) {
    return Array.isArray(setting) ? setting[0] + (setting[1] - setting[0]) * this.intensity : setting;
  }

  scheduleMusic() {
    if (!this.musicMode) return;
    const config = MUSIC[this.musicMode];
    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD) {
      const stepLength = 60 / this.tune(config.bpm) / 2; // colcheia
      this.playStep(config, this.step, this.nextStepTime - this.ctx.currentTime, stepLength);
      this.nextStepTime += stepLength;
      this.step++;
    }
  }

  playStep(config, step, delay, stepLength) {
    const out = this.music;

    // Bordão: nota longa que muda a cada dois compassos.
    if (step % 32 === 0) {
      const root = step % 64 === 0 ? 55 : 49;
      this.tone({ freq: root, duration: stepLength * 32, volume: 0.16, attack: 1.2, delay, out });
      this.tone({ freq: root * 1.5, type: 'triangle', duration: stepLength * 32, volume: 0.05, attack: 1.6, delay, out });
    }

    if (config.drums) {
      // Taiko: forte no tempo 1, fraco no meio e batidas rápidas quando esquenta.
      if (step % 16 === 0) this.drum({ volume: 0.4, pitch: 105, delay, out });
      else if (step % 8 === 0 && this.intensity > 0.25) this.drum({ volume: 0.22, pitch: 130, delay, out });
      else if (step % 16 === 14 && this.intensity > 0.6) this.drum({ volume: 0.14, pitch: 170, delay, out });
    }

    if (config.bass && this.intensity > 0.45 && step % 4 === 0) {
      const degree = BASS_PATTERN[(step / 4) % BASS_PATTERN.length];
      this.tone({ freq: scaleNote(55, degree), type: 'triangle', duration: stepLength * 3, volume: 0.13, delay, out });
    }

    // Koto: passeia pela escala, mais notas quanto mais intensa a música.
    if (step % 2 === 0 && Math.random() < this.tune(config.pluck)) {
      this.degree = Math.max(0, Math.min(9, this.degree + Math.floor(Math.random() * 5) - 2));
      const freq = scaleNote(BASE_NOTE, this.degree);
      this.tone({ freq, type: 'triangle', duration: 0.7, volume: 0.1, attack: 0.003, delay, out });
      this.tone({ freq: freq * 2, duration: 0.3, volume: 0.03, attack: 0.003, delay, out });
    }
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

  // Evolução de arma: subida brilhante com um estrondo de taiko.
  evolve: (a) => {
    a.drum({ volume: 0.5 });
    [0, 2, 3, 5, 7].forEach((degree, i) => {
      a.tone({ freq: scaleNote(440, degree), duration: 0.5, volume: 0.12, type: 'triangle', delay: 0.1 + i * 0.09 });
      a.tone({ freq: scaleNote(440, degree) * 2, duration: 0.4, volume: 0.05, type: 'sine', delay: 0.1 + i * 0.09 });
    });
  },

  // Corrente girando e voltando: chiado metálico curto.
  kusari: (a) => {
    a.noise({ from: 1800, to: 6000, q: 4, duration: 0.18, volume: 0.1 });
    a.tone({ freq: 1400, to: 900, type: 'triangle', duration: 0.1, volume: 0.05, delay: 0.05 });
  },

  // Mergulho do Tengu: vento que sobe e some.
  whoosh: (a) => a.noise({ from: 400, to: 3200, q: 1.2, duration: 0.3, volume: 0.14 }),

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

  // Onigiri pequeno dos yokais: um "plim" curto, para não cansar.
  healsmall: (a) => a.tone({ freq: 760, to: 1010, duration: 0.14, volume: 0.07, type: 'sine' }),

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
