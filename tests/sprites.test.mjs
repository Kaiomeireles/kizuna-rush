// Testes da matemática dos sprites. Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SPRITES, HEROES, ENEMIES, YOKAI_SPRITES } from '../js/config.js';
import { animationFor, directionIndex, frameIndex, yokaiDrawSize } from '../js/sprites.js';

const T = Math.PI * 2;

test('direções seguem a ordem leste, sudeste, sul, sudoeste, oeste, noroeste, norte, nordeste', () => {
  // O eixo y da tela cresce para baixo, então 90° é "sul".
  const esperado = [0, 1, 2, 3, 4, 5, 6, 7];
  esperado.forEach((linha, i) => assert.equal(directionIndex((i * T) / 8), linha));
  assert.equal(directionIndex(Math.PI / 2), 2);
  assert.equal(directionIndex(-Math.PI / 2), 6);
});

test('ângulos negativos e acima de uma volta caem na linha certa', () => {
  assert.equal(directionIndex(-T / 8), 7);
  assert.equal(directionIndex(T + 0.01), 0);
  assert.equal(directionIndex(T * 5 - 0.01), 0);
});

test('o quadro da animação repete em laço e nunca passa do total', () => {
  const run = SPRITES.animations.run;
  const vistos = new Set();
  for (let t = 0; t < 5; t += 0.01) {
    const f = frameIndex(t, run);
    assert.ok(f >= 0 && f < run.frames);
    vistos.add(f);
  }
  assert.equal(vistos.size, run.frames);
});

test('parado toca idle e andando toca run', () => {
  assert.equal(animationFor(0), 'idle');
  assert.equal(animationFor(SPRITES.runSpeed), 'idle');
  assert.equal(animationFor(SPRITES.runSpeed + 1), 'run');
});

test('só entram em SPRITES.heroes ids de heróis que existem', () => {
  const ids = HEROES.map((hero) => hero.id);
  for (const id of SPRITES.heroes) assert.ok(ids.includes(id), id);
});

test('toda animação tem quadros e velocidade válidos', () => {
  for (const [nome, anim] of Object.entries(SPRITES.animations)) {
    assert.ok(Number.isInteger(anim.frames) && anim.frames > 0, nome);
    assert.ok(anim.fps > 0, nome);
  }
});

test('todo yokai do jogo tem tamanho de sprite configurado', () => {
  for (const type of Object.keys(ENEMIES)) assert.ok(YOKAI_SPRITES.scale[type] > 0, type);
});

test('o sprite do yokai cresce com o raio e yokai desconhecido não tem sprite', () => {
  assert.equal(yokaiDrawSize('oni', 20), 20 * YOKAI_SPRITES.scale.oni);
  assert.ok(yokaiDrawSize('gashadokuro', 46) > yokaiDrawSize('oni', 20));
  assert.equal(yokaiDrawSize('fantasma-que-nao-existe', 10), null);
});

test('a animação dos yokais repete em laço', () => {
  const { frames, fps } = YOKAI_SPRITES.animation;
  assert.equal(frameIndex(0, YOKAI_SPRITES.animation), 0);
  assert.equal(frameIndex(frames / fps, YOKAI_SPRITES.animation), 0);
});
