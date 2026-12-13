// Som do jogo, gerado por código com a Web Audio API: nenhum arquivo de áudio.
// O navegador só libera o som depois de um toque ou tecla do jogador, então
// o AudioContext nasce em unlock(), chamado no primeiro gesto.
//
// O que tem aqui:
//   blocos de som   tone, noise, pluck (corda), bell (sino), flute (flauta), pad, kick/snare/hat, drum (taiko)
//   reverb          um eco de sala curto, que dá corpo à música e aos sinos
//   música          uma trilha de menu e uma por mapa (Asakusa, Kyoto e Pátio), mais rápidas e cheias com a partida
//   clima           chuva e trovão em Asakusa, vento e grilos em Kyoto, sininhos de vento e pássaros no Pátio
//   efeitos         armas, passos de cada herói em cada piso, yokais, itens, chefes

const MASTER_VOLUME = 0.7;
const SFX_VOLUME = 0.9;
const MUSIC_VOLUME = 0.38;
const AMBIENCE_VOLUME = 0.55;

// Música: o agendador olha um pouco à frente e marca as notas no relógio do
// áudio, que é muito mais preciso que setTimeout.
const SCHEDULE_AHEAD = 0.35; // segundos
const SCHEDULE_EVERY = 100; // milissegundos
const BASE_NOTE = 220; // lá, base da escala do menu

// Escala hirajoshi (típica do koto): dá o clima japonês às notas.
// Semitons a partir da nota base.
export const HIRAJOSHI = [0, 2, 3, 7, 8];
// Pentatônica menor, para o neon de Asakusa.
const MINOR_PENTATONIC = [0, 3, 5, 7, 10];

/** Frequência de uma nota da escala: grau 0 é a base; passa de 4 sobe a oitava. */
export const scaleNote = (root, degree, scale = HIRAJOSHI) => {
  const octave = Math.floor(degree / scale.length);
  const semitone = scale[((degree % scale.length) + scale.length) % scale.length];
  return root * 2 ** (octave + semitone / 12);
};

/** Frequência de uma nota a `semitones` da base. */
const semi = (root, semitones) => root * 2 ** (semitones / 12);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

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
  vanish: 0.25,
  emerge: 0.25,
};

// ---------------------------------------------------------------
// Músicas de batalha, uma por mapa. Cada uma é uma função chamada a cada colcheia (`step`);
// `len` é a duração de uma colcheia e `delay`, quando ela toca a partir de agora.
// `a.intensity` (0 a 1) sobe com a partida: mais camadas e mais rápido.
// ---------------------------------------------------------------

// Asakusa · "Chuva de Neon": synthwave em lá menor. Pad, baixo pulsante, arpejo e bateria eletrônica.
const NEON_CHORDS = [
  { root: 55, tones: [0, 3, 7] }, // Am
  { root: 43.65, tones: [0, 4, 7] }, // F
  { root: 65.41, tones: [0, 4, 7] }, // C
  { root: 49, tones: [0, 4, 7] }, // G
];

function neonRain(a, step, delay, len) {
  const out = a.music;
  const bar = Math.floor(step / 8) % NEON_CHORDS.length;
  const chord = NEON_CHORDS[bar];
  const beat = step % 8;
  const hot = a.intensity;

  if (beat === 0) {
    // Pad: três notas do acorde, com ataque lento.
    for (const t of chord.tones) a.pad({ freq: semi(chord.root * 4, t), duration: len * 8.5, volume: 0.03, delay, out });
  }

  // Baixo: uma nota longa por compasso; depois vira pulso de colcheias.
  if (hot < 0.25) {
    if (beat === 0) a.tone({ freq: chord.root, type: 'sawtooth', duration: len * 7, volume: 0.07, attack: 0.02, delay, out, lowpass: 380 });
  } else {
    const octave = beat % 4 === 3 ? 2 : 1;
    a.tone({ freq: chord.root * octave, type: 'sawtooth', duration: len * 0.9, volume: 0.085, attack: 0.004, delay, out, lowpass: 420 + hot * 500 });
  }

  // Bateria: bumbo nos tempos, caixa no 2 e no 4, chimbal nos contratempos.
  if (hot > 0.08) {
    if (beat % 2 === 0) a.kick({ volume: 0.3, delay, out });
    if (hot > 0.2 && beat % 4 === 2) a.snare({ volume: 0.16, delay, out });
    if (hot > 0.15) a.hat({ volume: beat % 2 ? 0.05 : 0.025, delay: delay + (beat % 2 ? 0 : len / 2), out });
    if (hot > 0.6) a.hat({ volume: 0.03, delay: delay + len / 2, out });
  } else if (beat === 0) {
    a.kick({ volume: 0.22, delay, out });
  }

  // Arpejo em semicolcheias (duas por colcheia), com o brilho de uma onda quadrada filtrada.
  if (hot > 0.12) {
    const pattern = [0, 1, 2, 1, 2, 1, 0, 2];
    for (let i = 0; i < 2; i++) {
      const tone = chord.tones[pattern[(step * 2 + i) % pattern.length]];
      const octave = (step * 2 + i) % 8 >= 4 ? 4 : 2;
      a.tone({ freq: semi(chord.root * 4 * octave / 2, tone), type: 'square', duration: len * 0.55, volume: 0.022, attack: 0.003, delay: delay + (len / 2) * i, out, lowpass: 2600 });
    }
  }

  // Melodia: pentatônica menor, só quando a partida esquenta.
  if (hot > 0.45 && step % 2 === 0 && Math.random() < 0.45) {
    a.degree = Math.max(0, Math.min(9, a.degree + Math.floor(Math.random() * 5) - 2));
    const freq = scaleNote(220, a.degree, MINOR_PENTATONIC);
    a.pluck({ freq, duration: len * 3, volume: 0.07, delay, out, bright: 4 });
  }
}

// Kyoto · "Mil Portões": koto, flauta shakuhachi, bordão e taiko lento, em escala hirajoshi.
function thousandGates(a, step, delay, len) {
  const out = a.music;
  const hot = a.intensity;

  // Bordão que muda a cada quatro compassos, com um sino de templo grave.
  if (step % 32 === 0) {
    const root = step % 64 === 0 ? 73.4 : 65.4;
    a.tone({ freq: root, duration: len * 32, volume: 0.15, attack: 1.4, delay, out });
    a.tone({ freq: root * 1.5, type: 'triangle', duration: len * 32, volume: 0.045, attack: 1.8, delay, out });
    a.bell({ freq: root * 2, duration: 5, volume: 0.05, delay, out });
  }

  // Taiko: lento, forte no começo de cada dois compassos.
  if (step % 16 === 0) a.drum({ volume: 0.36, pitch: 100, delay, out });
  else if (step % 16 === 8 && hot > 0.2) a.drum({ volume: 0.2, pitch: 125, delay, out });
  else if ((step % 16 === 12 || step % 16 === 14) && hot > 0.55) a.drum({ volume: 0.13, pitch: 165, delay, out });

  // Koto: ostinato de quatro notas e passeio livre pela escala.
  if (step % 2 === 0 && Math.random() < a.tune([0.3, 0.8])) {
    a.degree = Math.max(0, Math.min(9, a.degree + Math.floor(Math.random() * 5) - 2));
    const freq = scaleNote(293.66, a.degree);
    a.pluck({ freq, duration: 1.1, volume: 0.1, delay, out, bright: 5 });
    if (Math.random() < 0.3) a.pluck({ freq: freq * 2, duration: 0.5, volume: 0.03, delay: delay + len / 2, out, bright: 3 });
  }
  if (hot > 0.35 && step % 4 === 0) {
    const ostinato = [0, 2, 3, 2];
    a.pluck({ freq: scaleNote(146.83, ostinato[(step / 4) % 4]), duration: 0.5, volume: 0.07, delay, out, bright: 4 });
  }

  // Shakuhachi: uma frase longa e respirada de tempos em tempos.
  if (step % 24 === 8 && hot > 0.1) {
    const degree = pickOne([4, 5, 6, 7, 8]);
    a.flute({ freq: scaleNote(293.66, degree), duration: len * 7, volume: 0.06, delay, out });
  }
}

// Pátio da Academia · "Dojo": taiko em marcha, shamisen e o estalo do hyoshigi.
const DOJO_RIFF = [0, null, 3, 2, 0, null, 4, 3, 0, 0, 3, null, 2, 3, 4, 3]; // graus por colcheia, em 2 compassos

function dojoDrums(a, step, delay, len) {
  const out = a.music;
  const hot = a.intensity;
  const beat = step % 8;

  // Taiko em marcha: dom (grave) nos tempos fortes, ka (agudo) entre eles.
  if (beat === 0) a.drum({ volume: 0.4, pitch: 95, delay, out });
  else if (beat === 4) a.drum({ volume: 0.28, pitch: 120, delay, out });
  else if ((beat === 2 || beat === 6) && hot > 0.15) a.drum({ volume: 0.14, pitch: 190, delay, out });
  else if (beat % 2 === 1 && hot > 0.6) a.drum({ volume: 0.09, pitch: 210, delay, out });

  // Shamisen: o riff de dois compassos, com corda mais brilhante conforme a partida esquenta.
  const degree = DOJO_RIFF[step % DOJO_RIFF.length];
  if (degree !== null && (hot > 0.05 || step % 4 === 0)) {
    a.pluck({ freq: scaleNote(164.81, degree + (step % 32 >= 16 ? 5 : 0)), duration: 0.45, volume: 0.1, delay, out, bright: 8 });
  }

  // Baixo grave a cada tempo, quando esquenta.
  if (hot > 0.4 && step % 4 === 0) {
    a.tone({ freq: scaleNote(82.41, DOJO_RIFF[step % 16] ?? 0), type: 'triangle', duration: len * 3, volume: 0.12, delay, out });
  }

  // Hyoshigi: dois estalos de madeira a cada quatro compassos.
  if (hot > 0.3 && step % 32 === 30) {
    a.clack({ volume: 0.14, delay, out });
    a.clack({ volume: 0.12, delay: delay + len / 2, out });
  }

  // Fue: flauta ao fundo, de vez em quando.
  if (step % 32 === 16 && hot > 0.45) a.flute({ freq: scaleNote(329.63, pickOne([4, 5, 6, 7])), duration: len * 8, volume: 0.05, delay, out });
}

const BATTLE_MUSIC = {
  asakusa: { bpm: [112, 144], play: neonRain },
  kyoto: { bpm: [78, 108], play: thousandGates },
  patio: { bpm: [98, 136], play: dojoDrums },
};
const DEFAULT_BATTLE = 'kyoto';

// Menu: koto calmo e um bordão.
function menuTrack(a, step, delay, len) {
  const out = a.music;
  if (step % 32 === 0) {
    const root = step % 64 === 0 ? 55 : 49;
    a.tone({ freq: root, duration: len * 32, volume: 0.14, attack: 1.2, delay, out });
    a.tone({ freq: root * 1.5, type: 'triangle', duration: len * 32, volume: 0.045, attack: 1.6, delay, out });
  }
  if (step % 2 === 0 && Math.random() < 0.3) {
    a.degree = Math.max(0, Math.min(9, a.degree + Math.floor(Math.random() * 5) - 2));
    a.pluck({ freq: scaleNote(BASE_NOTE, a.degree), duration: 1.0, volume: 0.1, delay, out, bright: 5 });
  }
}
const MENU = { bpm: 74, play: menuTrack };

// ---------------------------------------------------------------
// Clima sonoro de cada mapa: uma camada contínua e eventos sorteados de tempos em tempos.
// ---------------------------------------------------------------

const AMBIENCE = {
  // Chuva fina e constante, zumbido de cidade, trovão distante e hovercars passando.
  asakusa: {
    bed: { type: 'bandpass', from: 2600, q: 0.45, volume: 0.05 },
    hum: [50, 100],
    events: [
      { every: [14, 30], play: (a) => a.thunder() },
      { every: [6, 13], play: (a) => a.hovercar() },
      { every: [2, 6], play: (a) => a.drip() },
    ],
  },
  // Vento no bambu, grilos, gotas d'água e o sino do templo.
  kyoto: {
    bed: { type: 'bandpass', from: 520, q: 0.7, volume: 0.04, sway: 0.13 },
    events: [
      { every: [0.5, 1.8], play: (a) => a.cricket() },
      { every: [4, 9], play: (a) => a.drip() },
      { every: [22, 38], play: (a) => a.bell({ freq: 196, duration: 6, volume: 0.05 }) },
    ],
  },
  // Brisa leve, sininhos de vento (furin) e pássaros.
  patio: {
    bed: { type: 'lowpass', from: 420, q: 0.5, volume: 0.03, sway: 0.09 },
    events: [
      { every: [3, 7], play: (a) => a.furin() },
      { every: [5, 11], play: (a) => a.bird() },
    ],
  },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastPlayed = {};
    this.xpChain = 0;
    this.lastXp = 0;
    this.musicMode = null; // 'menu' | 'battle' | null
    this.musicMap = null; // mapa da trilha de batalha
    this.intensity = 0; // 0 a 1, sobe com a partida
    this.musicTimer = null;
    this.step = 0;
    this.nextStepTime = 0;
    this.degree = 4;
    this.scene = { hero: 'akari', surface: 'stone' }; // quem anda e em que chão, para os passos
    this.stepSide = 0;
    this.ambience = null;
    this.ambienceMap = null;
  }

  /** Cria o AudioContext (precisa vir de um gesto do jogador). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    this.init(new Context());
    if (this.musicMode) this.beginMusic();
    if (this.ambienceMap) this.beginAmbience();
  }

  /** Liga os nós de volume, o reverb e o ruído em cima de um contexto (também usado nos testes). */
  init(ctx) {
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : MASTER_VOLUME;
    // O compressor segura os picos quando muitos sons tocam juntos.
    const compressor = ctx.createDynamicsCompressor();
    this.master.connect(compressor).connect(ctx.destination);

    this.sfx = ctx.createGain();
    this.sfx.gain.value = SFX_VOLUME;
    this.sfx.connect(this.master);
    this.music = ctx.createGain();
    this.music.gain.value = MUSIC_VOLUME;
    this.music.connect(this.master);
    this.ambienceOut = ctx.createGain();
    this.ambienceOut.gain.value = AMBIENCE_VOLUME;
    this.ambienceOut.connect(this.master);

    // Reverb: um impulso de ruído que some depressa, misturado em pouca quantidade.
    const seconds = 1.7;
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6;
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    this.reverb.connect(wet).connect(this.master);
    for (const [bus, amount] of [[this.music, 0.3], [this.sfx, 0.1], [this.ambienceOut, 0.25]]) {
      const send = ctx.createGain();
      send.gain.value = amount;
      bus.connect(send).connect(this.reverb);
    }

    // Ruído branco, reaproveitado por todos os efeitos: um segundo para os golpes e quatro para a camada contínua.
    this.noiseBuffer = this.makeNoise(1);
    this.bedBuffer = this.makeNoise(4);
  }

  makeNoise(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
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

  /** Quem está jogando e em que chão: muda o som dos passos. */
  setScene({ hero, surface }) {
    this.scene = { hero, surface };
  }

  /** Variação aleatória pequena (1 ± amount), para o mesmo efeito não soar sempre igual. */
  vary(amount = 0.06) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  // ---------------------------------------------------------------
  // Blocos de som
  // ---------------------------------------------------------------

  /**
   * Nota simples com envelope de volume. `to` faz a frequência deslizar
   * (queda para pancadas, subida para brilhos). `lowpass` escurece o timbre.
   */
  tone({ freq, to = freq, type = 'sine', duration = 0.15, volume = 0.2, delay = 0, attack = 0.005, out = this.sfx, lowpass = 0 }) {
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
    let tail = osc;
    if (lowpass) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      osc.connect(filter);
      tail = filter;
    }
    tail.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** Rajada de ruído filtrado: vento, corte, estouro. `attack` suaviza a entrada (assobios). */
  noise({ from = 1000, to = from, type = 'bandpass', q = 1, duration = 0.15, volume = 0.2, delay = 0, attack = 0, out = this.sfx }) {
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
    if (attack > 0) {
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + attack);
    } else {
      gain.gain.setValueAtTime(volume, start);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(out);
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration + 0.02);
  }

  /** Corda dedilhada (koto, shamisen): onda serra cujo brilho cai logo depois da palhetada. */
  pluck({ freq, duration = 0.6, volume = 0.1, delay = 0, out = this.music, bright = 6 }) {
    const { ctx } = this;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(Math.min(9000, freq * bright), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 1.1), start + duration * 0.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** Sino: vários parciais fora de harmonia, que somem em tempos diferentes. */
  bell({ freq, duration = 2, volume = 0.1, delay = 0, out = this.sfx }) {
    [[1, 1], [2.76, 0.5], [5.4, 0.3], [8.93, 0.15]].forEach(([ratio, level], i) => {
      this.tone({ freq: freq * ratio, duration: duration / (1 + i * 0.7), volume: volume * level, delay, attack: 0.002, out });
    });
  }

  /** Flauta (shakuhachi/fue): onda suave com vibrato e um sopro de ruído. */
  flute({ freq, duration = 2, volume = 0.06, delay = 0, out = this.music }) {
    const { ctx } = this;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 5.2;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, start);
    depth.gain.linearRampToValueAtTime(freq * 0.012, start + duration * 0.6);
    vibrato.connect(depth).connect(osc.frequency);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.35, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(out);
    osc.start(start);
    vibrato.start(start);
    osc.stop(start + duration + 0.02);
    vibrato.stop(start + duration + 0.02);
    this.noise({ from: freq * 2, q: 3, duration, volume: volume * 0.35, delay, attack: 0.25, out });
  }

  /** Pad: duas ondas serra levemente desafinadas, com ataque lento e filtro fechado. */
  pad({ freq, duration = 2, volume = 0.04, delay = 0, out = this.music }) {
    this.tone({ freq, type: 'sawtooth', duration, volume, attack: Math.min(0.6, duration * 0.3), delay, out, lowpass: 1100 });
    this.tone({ freq: freq * 1.007, type: 'sawtooth', duration, volume, attack: Math.min(0.6, duration * 0.3), delay, out, lowpass: 1100 });
  }

  /** Tambor taiko: pancada grave que cai de tom, com o estalo da pele e o corpo da caixa. */
  drum({ volume = 0.5, pitch = 150, delay = 0, out = this.sfx } = {}) {
    this.tone({ freq: pitch, to: pitch * 0.3, duration: 0.34, volume, delay, type: 'sine', out });
    this.tone({ freq: pitch * 0.5, to: pitch * 0.25, duration: 0.5, volume: volume * 0.45, delay, type: 'sine', out });
    this.noise({ from: 900, to: 200, type: 'lowpass', duration: 0.08, volume: volume * 0.6, delay, out });
  }

  /** Bumbo eletrônico. */
  kick({ volume = 0.3, delay = 0, out = this.music } = {}) {
    this.tone({ freq: 150, to: 42, duration: 0.18, volume, delay, attack: 0.002, out });
    this.noise({ from: 4000, to: 400, type: 'lowpass', duration: 0.02, volume: volume * 0.4, delay, out });
  }

  /** Caixa eletrônica. */
  snare({ volume = 0.16, delay = 0, out = this.music } = {}) {
    this.noise({ from: 2400, to: 1500, q: 0.8, duration: 0.14, volume, delay, out });
    this.tone({ freq: 200, to: 140, type: 'triangle', duration: 0.1, volume: volume * 0.6, delay, out });
  }

  /** Chimbal fechado. */
  hat({ volume = 0.05, delay = 0, out = this.music } = {}) {
    this.noise({ from: 8000, type: 'highpass', q: 0.7, duration: 0.04, volume, delay, out });
  }

  /** Estalo de madeira (hyoshigi, geta). */
  clack({ volume = 0.1, delay = 0, out = this.sfx, pitch = 1 } = {}) {
    this.tone({ freq: 1500 * pitch, to: 700 * pitch, type: 'triangle', duration: 0.035, volume, delay, attack: 0.001, out });
    this.noise({ from: 2400, q: 3, duration: 0.02, volume: volume * 0.8, delay, out });
  }

  // ---------------------------------------------------------------
  // Sons do clima
  // ---------------------------------------------------------------

  /** Trovão: um rumor grave que sobe devagar e some. */
  thunder() {
    this.noise({ from: 160, to: 60, type: 'lowpass', q: 0.7, duration: 3.2, volume: 0.22, attack: 0.5, out: this.ambienceOut });
    this.tone({ freq: 48, to: 32, duration: 2.6, volume: 0.1, attack: 0.5, out: this.ambienceOut });
  }

  /** Hovercar passando ao longe: zumbido que sobe e desce. */
  hovercar() {
    const pan = this.vary(0.25);
    this.noise({ from: 260 * pan, to: 900 * pan, q: 1.4, duration: 1.2, volume: 0.05, attack: 0.5, out: this.ambienceOut });
    this.noise({ from: 900 * pan, to: 240 * pan, q: 1.4, duration: 1.2, volume: 0.05, delay: 0.6, out: this.ambienceOut });
    this.tone({ freq: 110 * pan, to: 170 * pan, duration: 1.4, volume: 0.02, attack: 0.6, out: this.ambienceOut });
  }

  /** Pingo d'água. */
  drip() {
    const f = 900 * this.vary(0.3);
    this.tone({ freq: f, to: f * 1.7, duration: 0.07, volume: 0.12, attack: 0.002, out: this.ambienceOut });
    this.tone({ freq: f * 1.4, to: f * 2.2, duration: 0.05, volume: 0.02, attack: 0.002, delay: 0.03, out: this.ambienceOut });
  }

  /** Grilo: uma série de chiados agudos e rápidos. */
  cricket() {
    const f = 4300 * this.vary(0.08);
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) this.tone({ freq: f, to: f * 1.02, duration: 0.03, volume: 0.04, attack: 0.004, delay: i * 0.055, out: this.ambienceOut });
  }

  /** Sininho de vento (furin): uma nota aguda de vidro. */
  furin() {
    this.bell({ freq: scaleNote(1318, pickOne([0, 1, 2, 3, 4])), duration: 2.4, volume: 0.06, out: this.ambienceOut });
  }

  /** Pássaro: dois ou três pios que sobem de tom. */
  bird() {
    const f = 2500 * this.vary(0.25);
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) this.tone({ freq: f, to: f * 1.45, duration: 0.09, volume: 0.05, attack: 0.01, delay: i * 0.14, out: this.ambienceOut });
  }

  /** Começa o clima do mapa: camada contínua de ruído e eventos sorteados. */
  startAmbience(mapId) {
    if (this.ambienceMap === mapId && this.ambience) return;
    this.stopAmbience();
    this.ambienceMap = mapId;
    if (this.ctx) this.beginAmbience();
  }

  beginAmbience() {
    const config = AMBIENCE[this.ambienceMap];
    if (!config || !this.ctx) return;
    const { ctx } = this;
    const nodes = [];

    if (config.bed) {
      const source = ctx.createBufferSource();
      source.buffer = this.bedBuffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = config.bed.type;
      filter.frequency.value = config.bed.from;
      filter.Q.value = config.bed.q;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(config.bed.volume, ctx.currentTime + 2);
      source.connect(filter).connect(gain).connect(this.ambienceOut);
      source.start();
      nodes.push(source);
      if (config.bed.sway) {
        // O vento sobe e desce devagar.
        const lfo = ctx.createOscillator();
        lfo.frequency.value = config.bed.sway;
        const depth = ctx.createGain();
        depth.gain.value = config.bed.volume * 0.7;
        lfo.connect(depth).connect(gain.gain);
        lfo.start();
        nodes.push(lfo);
      }
    }
    for (const freq of config.hum ?? []) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = 0.005;
      osc.connect(gain).connect(this.ambienceOut);
      osc.start();
      nodes.push(osc);
    }

    const now = ctx.currentTime;
    const events = (config.events ?? []).map((event) => ({ ...event, next: now + 1 + Math.random() * event.every[1] }));
    const timer = setInterval(() => {
      const time = ctx.currentTime;
      for (const event of events) {
        if (time < event.next) continue;
        event.play(this);
        event.next = time + event.every[0] + Math.random() * (event.every[1] - event.every[0]);
      }
    }, 250);
    this.ambience = { nodes, timer };
  }

  stopAmbience() {
    this.ambienceMap = null;
    if (!this.ambience) return;
    clearInterval(this.ambience.timer);
    for (const node of this.ambience.nodes) {
      try {
        node.stop(this.ctx.currentTime + 0.05);
      } catch {
        // já parou
      }
    }
    this.ambience = null;
  }

  // ---------------------------------------------------------------
  // Música
  // ---------------------------------------------------------------

  /** Começa a trilha: 'menu' (calma) ou 'battle' (a música do mapa `mapId`). */
  startMusic(mode, mapId = null) {
    if (this.musicMode === mode && this.musicMap === mapId) return;
    this.musicMode = mode;
    this.musicMap = mapId;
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

  /** A trilha que está valendo: a do menu ou a do mapa (Kyoto se o mapa não tiver a sua). */
  track() {
    if (this.musicMode === 'menu') return MENU;
    return BATTLE_MUSIC[this.musicMap] ?? BATTLE_MUSIC[DEFAULT_BATTLE];
  }

  /** Marca no relógio do áudio todas as colcheias até `horizon` (segundos do relógio do contexto). */
  scheduleMusic(horizon = this.ctx.currentTime + SCHEDULE_AHEAD) {
    if (!this.musicMode) return;
    const track = this.track();
    while (this.nextStepTime < horizon) {
      const len = 60 / this.tune(track.bpm) / 2; // colcheia
      track.play(this, this.step, this.nextStepTime - this.ctx.currentTime, len);
      this.nextStepTime += len;
      this.step++;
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

// ---------------------------------------------------------------
// Passos: cada herói tem o seu som e cada piso acrescenta o dele.
// ---------------------------------------------------------------

function footstep(a) {
  const { hero, surface } = a.scene;
  const v = a.vary(0.12);
  a.stepSide ^= 1;
  const side = a.stepSide ? 1 : 0.92; // o outro pé soa um pouquinho diferente

  if (hero === 'daichi') {
    // Samurai: passo pesado, com o tilintar da armadura.
    a.tone({ freq: 96 * v * side, to: 52, duration: 0.11, volume: 0.22, attack: 0.002 });
    a.noise({ from: 800, to: 300, type: 'lowpass', duration: 0.07, volume: 0.16 });
    if (Math.random() < 0.55) a.noise({ from: 3400 * v, q: 9, duration: 0.06, volume: 0.07, delay: 0.015 });
  } else if (hero === 'yumi') {
    // Onmyōji: geta de madeira, dois toques secos.
    a.clack({ volume: 0.14, pitch: v * side });
    a.clack({ volume: 0.08, pitch: v * 1.35, delay: 0.022 });
  } else {
    // Ninja: toque leve e rápido, quase só o ar.
    a.noise({ from: 2600 * v, to: 1500, type: 'highpass', q: 0.6, duration: 0.04, volume: 0.16 });
    a.tone({ freq: 1700 * v * side, to: 900, duration: 0.03, volume: 0.045, attack: 0.001 });
  }

  if (surface === 'wet') {
    // Poça de neon: um respingo.
    a.noise({ from: 3600 * v, to: 1400, q: 1.4, duration: 0.09, volume: 0.08, delay: 0.006 });
  } else if (surface === 'gravel') {
    // Cascalho: uma sequência de grãos estalando.
    for (let i = 0; i < 4; i++) a.noise({ from: 2400 + Math.random() * 1600, q: 0.9, duration: 0.022, volume: 0.06, delay: i * 0.012 });
  } else {
    // Pedra: um tique limpo.
    a.tone({ freq: 3200 * v, to: 2400, duration: 0.014, volume: 0.04, attack: 0.001 });
  }
}

// Cada efeito recebe o motor e faz seus blocos de som.
const EFFECTS = {
  click: (a) => a.tone({ freq: 880, to: 1320, duration: 0.07, volume: 0.12, type: 'triangle' }),

  step: footstep,

  // Shuriken: um assobio fino de metal cortando o ar, com um brilho agudo no fim.
  shuriken: (a) => {
    const v = a.vary(0.08);
    a.noise({ from: 3000 * v, to: 9000 * v, q: 5, duration: 0.1, volume: 0.45, attack: 0.012 });
    a.tone({ freq: 5200 * v, to: 6900 * v, duration: 0.07, volume: 0.05, attack: 0.004 });
    a.tone({ freq: 2600 * v, to: 3400 * v, type: 'triangle', duration: 0.1, volume: 0.03 });
  },

  // Evolução de arma: subida brilhante com um estrondo de taiko.
  evolve: (a) => {
    a.drum({ volume: 0.5 });
    [0, 2, 3, 5, 7].forEach((degree, i) => {
      a.tone({ freq: scaleNote(440, degree), duration: 0.5, volume: 0.12, type: 'triangle', delay: 0.1 + i * 0.09 });
      a.tone({ freq: scaleNote(440, degree) * 2, duration: 0.4, volume: 0.05, type: 'sine', delay: 0.1 + i * 0.09 });
    });
    a.bell({ freq: 1760, duration: 1.6, volume: 0.06, delay: 0.5 });
  },

  // Corrente: estalos metálicos rápidos e o zumbido da foice girando.
  kusari: (a) => {
    const v = a.vary(0.1);
    for (let i = 0; i < 3; i++) {
      a.noise({ from: (3800 + Math.random() * 1800) * v, to: 2400, q: 9, duration: 0.05, volume: 0.28, delay: i * 0.045 + Math.random() * 0.012 });
      a.tone({ freq: (2600 + Math.random() * 900) * v, duration: 0.06, volume: 0.04, delay: i * 0.045 });
    }
    a.noise({ from: 500 * v, to: 2400 * v, q: 1, duration: 0.22, volume: 0.2, attack: 0.08 });
  },

  // Mergulho do Tengu: vento que sobe e some.
  whoosh: (a) => a.noise({ from: 400, to: 3200, q: 1.2, duration: 0.3, volume: 0.14 }),

  // Katana: o corte (ar que sobe e cai) e o "shing" do aço cantando.
  katana: (a) => {
    const v = a.vary(0.06);
    a.noise({ from: 900 * v, to: 5200 * v, q: 0.9, duration: 0.15, volume: 0.5, attack: 0.05 });
    a.noise({ from: 5200 * v, to: 700 * v, q: 1.2, duration: 0.14, volume: 0.3, delay: 0.12 });
    [2300, 3470, 5120].forEach((f, i) => a.tone({ freq: f * v, duration: 0.5 - i * 0.12, volume: 0.07 / (i + 1), delay: 0.05 }));
  },

  // Ofuda: papel balançando e um sininho de talismã.
  ofuda: (a) => {
    const v = a.vary(0.08);
    a.noise({ from: 6000, to: 3000, type: 'highpass', q: 0.7, duration: 0.08, volume: 0.14 });
    a.bell({ freq: 1320 * v, duration: 0.6, volume: 0.12, delay: 0.02 });
  },

  explode: (a) => {
    a.noise({ from: 1500, to: 120, type: 'lowpass', duration: 0.3, volume: 0.25 });
    a.tone({ freq: 140, to: 45, duration: 0.3, volume: 0.25 });
    a.noise({ from: 5000, type: 'highpass', duration: 0.12, volume: 0.05, delay: 0.03 });
  },

  taiko: (a) => a.drum({ volume: 0.55 }),

  hit: (a) => {
    const v = a.vary(0.1);
    a.tone({ freq: 240 * v, to: 110, type: 'square', duration: 0.05, volume: 0.045 });
  },

  kill: (a) => {
    const v = a.vary(0.12);
    a.tone({ freq: 520 * v, to: 180, type: 'triangle', duration: 0.09, volume: 0.1 });
    a.noise({ from: 2200, to: 700, q: 1, duration: 0.05, volume: 0.03 });
  },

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

  // Kitsune some numa fumaça e reaparece com um sininho.
  vanish: (a) => {
    a.noise({ from: 1800, to: 500, q: 1.2, duration: 0.18, volume: 0.07 });
    a.tone({ freq: 1180, to: 780, duration: 0.2, volume: 0.03, type: 'triangle' });
  },

  emerge: (a) => {
    a.tone({ freq: scaleNote(880, 0), duration: 0.3, volume: 0.04, type: 'triangle' });
    a.tone({ freq: scaleNote(880, 3), duration: 0.35, volume: 0.035, type: 'triangle', delay: 0.09 });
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

export const EFFECT_NAMES = Object.keys(EFFECTS);
export const BATTLE_MAPS = Object.keys(BATTLE_MUSIC);
export const AMBIENCE_MAPS = Object.keys(AMBIENCE);

export const audio = new AudioEngine();
