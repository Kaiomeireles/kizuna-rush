// Ponto de entrada: liga controles, regras, desenho e telas, e roda o laço.

import { audio } from './audio.js';
import { HEROES } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { leaderboard, scoreFor } from './leaderboard.js';
import { Renderer } from './renderer.js';
import { recordRun } from './stats.js';
import { loadSave, writeSave } from './storage.js';
import { UI } from './ui.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const input = new Input(canvas);
const renderer = new Renderer(canvas);
const ui = new UI();
const save = loadSave();

let game = null;
let lastRunDate = null; // usado para renomear a partida no ranking

// ---------- Telas ----------

function openMenu() {
  game = null;
  audio.startMusic('menu');
  ui.setHudVisible(false);
  ui.renderMenu(save, selectHero);
  ui.show('menu');
}

function selectHero(heroId) {
  save.selectedHero = heroId;
  writeSave(save);
  ui.renderMenu(save, selectHero);
}

function openDojo() {
  ui.renderDojo(save, buyUpgrade);
  ui.show('dojo');
}

function buyUpgrade(upgrade, cost) {
  if (save.coins < cost) return;
  save.coins -= cost;
  save.upgrades[upgrade.id] = (save.upgrades[upgrade.id] ?? 0) + 1;
  writeSave(save);
  ui.renderDojo(save, buyUpgrade);
}

async function openRanking() {
  ui.renderRanking(await leaderboard.top());
  ui.show('ranking');
}

// ---------- Partida ----------

function startRun() {
  const hero = HEROES.find((h) => h.id === save.selectedHero) ?? HEROES[0];
  game = new Game(hero, save, {
    onLevelUp: handleLevelUp,
    onGameOver: handleGameOver,
    onSound: (name, value) => audio.play(name, value),
  });
  audio.resume();
  audio.startMusic('battle');
  input.reset();
  ui.hideScreens();
  ui.setHudVisible(true);
}

function handleLevelUp(choices) {
  ui.showLevelUp(choices, (choice) => {
    game.applyChoice(choice);
    // Se subiu mais de um nível de uma vez, o Game já abriu a próxima escolha.
    if (game.state === 'playing') ui.hideScreens();
  });
}

async function handleGameOver(result) {
  audio.resume(); // pode ter vindo de "Desistir" com o som pausado
  audio.startMusic('menu');
  ui.setHudVisible(false);
  save.coins += result.coinsEarned;
  save.runs += 1;
  save.bestTime = Math.max(save.bestTime, result.time);
  writeSave(save);
  recordRun(result);

  const score = scoreFor(result);
  lastRunDate = new Date().toISOString();
  const position = await leaderboard.submit({
    name: save.playerName || 'Anônimo',
    heroId: result.heroId,
    time: Math.floor(result.time),
    kills: result.kills,
    level: result.level,
    victory: result.victory,
    score,
    date: lastRunDate,
  });
  ui.showGameOver(result, score, position, save.playerName);
}

function togglePause() {
  if (!game || (game.state !== 'playing' && game.state !== 'paused')) return;
  game.togglePause();
  if (game.state === 'paused') {
    audio.suspend();
    ui.showPause(game);
  } else {
    audio.resume();
    ui.hideScreens();
  }
}

// ---------- Som ----------

function applyMuted() {
  audio.setMuted(save.muted);
  $('btn-sound').classList.toggle('off', save.muted);
  $('btn-sound-menu').textContent = save.muted ? 'Som: desligado' : 'Som: ligado';
  $('btn-sound-menu').setAttribute('aria-pressed', String(!save.muted));
}

function toggleMuted() {
  document.activeElement?.blur(); // para a barra de espaço não apertar o botão de novo
  save.muted = !save.muted;
  writeSave(save);
  applyMuted();
}

// O navegador só libera o áudio depois de um gesto do jogador.
for (const type of ['pointerdown', 'keydown', 'touchend']) {
  window.addEventListener(type, () => audio.unlock(), { passive: true });
}
document.addEventListener('click', (event) => {
  if (event.target.closest('button')) audio.play('click');
});

// ---------- Botões e atalhos ----------

$('btn-sound').addEventListener('click', toggleMuted);
$('btn-sound-menu').addEventListener('click', toggleMuted);
document.getElementById('btn-start').addEventListener('click', startRun);
document.getElementById('btn-dojo').addEventListener('click', openDojo);
document.getElementById('btn-ranking').addEventListener('click', openRanking);
document.getElementById('btn-again').addEventListener('click', startRun);
document.getElementById('btn-menu').addEventListener('click', openMenu);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-quit').addEventListener('click', () => game?.finish(false));
document.getElementById('btn-ult').addEventListener('click', () => game?.useUltimate());
document.querySelectorAll('[data-back]').forEach((button) => button.addEventListener('click', openMenu));

document.getElementById('player-name').addEventListener('change', (event) => {
  save.playerName = event.target.value.trim().slice(0, 16);
  writeSave(save);
  if (lastRunDate) leaderboard.rename(lastRunDate, save.playerName || 'Anônimo');
});

window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'm' && event.target.tagName !== 'INPUT') toggleMuted();
});

input.onUltimate = () => game?.useUltimate();
input.onPause = togglePause;

// Pausa sozinho se o jogador trocar de aba ou bloquear o celular.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game?.state === 'playing') togglePause();
});

// ---------- Laço do jogo ----------

let last = performance.now();
let idleTime = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); // limita o passo se a aba travar
  last = now;

  if (game) {
    game.view.width = renderer.width;
    game.view.height = renderer.height;
    game.update(dt, input);
    audio.setIntensity(game.progress);
    renderer.render(game, input, game.state === 'playing' ? dt : 0);
    if (game.state !== 'over') ui.updateHud(game);
  } else {
    idleTime += dt;
    renderer.renderIdle(idleTime, dt);
  }

  requestAnimationFrame(frame);
}

applyMuted();
openMenu();
requestAnimationFrame(frame);
