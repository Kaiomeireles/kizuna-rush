// Testes do motor de som com um AudioContext de mentira: garante que todo efeito, passo, música e clima
// roda sem erro (a Web Audio real só existe no navegador). Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { HEROES, MAPS } = await import('../js/config.js');
const { AMBIENCE_MAPS, AudioEngine, BATTLE_MAPS, EFFECT_NAMES } = await import('../js/audio.js');

/** Nó de áudio de mentira: aceita qualquer chamada e propriedade, e `connect` devolve o destino como o real. */
const fakeNode = () => {
  const store = {};
  return new Proxy(function node() {}, {
    get: (target, prop) => {
      if (prop === 'connect') return (destination) => destination;
      if (!(prop in store)) store[prop] = fakeNode();
      return store[prop];
    },
    set: (target, prop, value) => {
      store[prop] = value;
      return true;
    },
    apply: () => fakeNode(),
  });
};

const newEngine = () => {
  const base = {
    currentTime: 0,
    sampleRate: 8000,
    state: 'running',
    createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }),
  };
  const ctx = new Proxy(base, { get: (target, prop) => (prop in target ? target[prop] : () => fakeNode()) });
  const engine = new AudioEngine();
  engine.init(ctx);
  return engine;
};

test('todo efeito de som toca sem erro', () => {
  const engine = newEngine();
  for (const name of EFFECT_NAMES) assert.doesNotThrow(() => engine.play(name), name);
  assert.ok(EFFECT_NAMES.includes('step') && EFFECT_NAMES.includes('healsmall') && EFFECT_NAMES.includes('vanish'));
});

test('os passos existem para cada herói em cada piso', () => {
  const engine = newEngine();
  const surfaces = new Set(MAPS.map((m) => m.surface));
  assert.ok(surfaces.size >= 3, 'cada mapa tem o seu piso');
  for (const hero of HEROES) {
    for (const surface of surfaces) {
      engine.setScene({ hero: hero.id, surface });
      for (let i = 0; i < 6; i++) assert.doesNotThrow(() => engine.play('step'), `${hero.id} em ${surface}`);
      engine.lastPlayed = {};
    }
  }
});

test('cada mapa tem a sua música de batalha e o seu clima sonoro', () => {
  for (const map of MAPS) {
    assert.ok(BATTLE_MAPS.includes(map.id), `música de ${map.id}`);
    assert.ok(AMBIENCE_MAPS.includes(map.id), `clima de ${map.id}`);
  }
});

test('as músicas tocam por minutos em qualquer intensidade, e as do menu também', () => {
  for (const mapId of [...BATTLE_MAPS, 'mapa-que-nao-existe']) {
    for (const intensity of [0, 0.3, 0.6, 1]) {
      const engine = newEngine();
      engine.musicMode = 'battle';
      engine.musicMap = mapId;
      engine.setIntensity(intensity);
      engine.nextStepTime = 0;
      assert.doesNotThrow(() => engine.scheduleMusic(180), `${mapId} a ${intensity}`);
      assert.ok(engine.step > 100, 'agendou muitas notas');
    }
  }
  const engine = newEngine();
  engine.musicMode = 'menu';
  engine.nextStepTime = 0;
  assert.doesNotThrow(() => engine.scheduleMusic(120));
});

test('o clima de cada mapa começa, dispara seus eventos e para', () => {
  for (const mapId of AMBIENCE_MAPS) {
    const engine = newEngine();
    engine.startAmbience(mapId);
    assert.ok(engine.ambience, `clima de ${mapId} ligado`);
    for (const name of ['thunder', 'hovercar', 'drip', 'cricket', 'furin', 'bird']) assert.doesNotThrow(() => engine[name](), name);
    engine.stopAmbience();
    assert.equal(engine.ambience, null);
  }
});

test('o herói emite um passo a cada ~62 px andados e nenhum parado', async () => {
  const { Game } = await import('../js/game.js');
  const sounds = [];
  const game = new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {}, onSound: (name) => sounds.push(name) });
  game.view = { width: 800, height: 450 };
  game.spawnTimer = 999;
  for (let i = 0; i < 120; i++) game.update(1 / 60, { direction: { x: 0, y: 0 } });
  assert.equal(sounds.filter((s) => s === 'step').length, 0, 'parado: sem passos');
  const start = game.player.x;
  for (let i = 0; i < 120; i++) game.update(1 / 60, { direction: { x: 1, y: 0 } }); // 2 s andando
  const walked = game.player.x - start;
  const steps = sounds.filter((s) => s === 'step').length;
  assert.ok(Math.abs(steps - walked / 62) <= 1.5, `${steps} passos em ${Math.round(walked)} px`);
});
