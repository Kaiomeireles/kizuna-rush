// Ponto de entrada: liga controles, regras, desenho e telas, e roda o laço.

import { auraColor, chooseAura } from './auras.js';
import { COLOR_MODES, nextColorMode, setColorMode } from './cores.js';
import { audio } from './audio.js';
import { DEV_MODE, EMOTES, HEROES, THREAT, isMapUnlocked, mapById, metaLockedReason } from './config.js';
import { Game } from './game.js';
import { createHaptics } from './haptics.js';
import { preloadArt } from './preload.js';
import { Input } from './input.js';
import { leaderboard, scoreFor } from './leaderboard.js';
import { ONLINE_CONFIG } from './online-config.js';
import { OnlineLeaderboard } from './online.js';
import { apelidoLimpo } from './nomes.js';
import { Renderer } from './renderer.js';
import { buySkin, equipSkin, equippedSkin, heroSpriteId } from './skins.js';
import { recordRun, totalsFromRuns } from './stats.js';
import { addRunToHeroStats, addRunToTotals, loadSave, writeSave } from './storage.js';
import { applyRunToMissions } from './missoes.js';
import { checkAchievements, runFromResult, runSnapshot } from './conquistas.js';
import { QualityGovernor } from './qualidade.js';
import { markNewsSeen } from './novidades.js';
import { CHALLENGE_MAP, applyChallengeRun, challengeOfWeek } from './desafio.js';
import { UI } from './ui.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const input = new Input(canvas);
const renderer = new Renderer(canvas);
const ui = new UI();
const save = loadSave();
save.totals ??= totalsFromRuns(); // quem já jogava ganha os totais do histórico

let game = null;
// Conquistas que saíram durante a partida em andamento (o aviso aparece na hora).
let liveAchievements = [];
let achievementClock = 0;
const online = new OnlineLeaderboard(ONLINE_CONFIG);

let lastRunDate = null; // usado para renomear a partida no ranking
let lastOnlineId = null; // id da partida no ranking mundial
let rankingRequest = 0; // descarta respostas de abas que já não estão abertas

// ---------- Telas ----------

function openMenu() {
  game = null;
  renderer.map = currentMap();
  audio.startMusic('menu');
  audio.stopAmbience();
  ui.setHudVisible(false);
  ui.renderMenu(save, selectHero, selectMap, selectThreat);
  ui.renderChallenge(save);
  ui.setNewsBadge(save);
  ui.show('menu');
}

/** Mais ou menos Ameaça: só até um nível acima do maior em que já venceu. */
function selectThreat(delta) {
  const limit = Math.min(THREAT.max, (save.threatCleared ?? -1) + 1);
  save.threat = Math.max(0, Math.min(limit, (save.threat ?? 0) + delta));
  writeSave(save);
  ui.renderMenu(save, selectHero, selectMap, selectThreat);
}

function selectHero(heroId) {
  save.selectedHero = heroId;
  writeSave(save);
  ui.renderMenu(save, selectHero, selectMap, selectThreat);
}

/** Mapa escolhido, ou o primeiro se o salvo estiver trancado. */
function currentMap() {
  const map = mapById(save.selectedMap);
  return isMapUnlocked(map, save.wins) ? map : mapById('asakusa');
}

function selectMap(mapId) {
  if (!isMapUnlocked(mapById(mapId), save.wins)) return;
  save.selectedMap = mapId;
  writeSave(save);
  renderer.map = currentMap();
  ui.renderMenu(save, selectHero, selectMap, selectThreat);
}

function openDojo() {
  ui.renderDojo(save, buyUpgrade);
  ui.renderAuras(save, pickAura);
  ui.show('dojo');
}

function pickAura(id) {
  if (!chooseAura(save, id)) return;
  writeSave(save);
  ui.renderAuras(save, pickAura);
}

function buyUpgrade(upgrade, cost) {
  const level = save.upgrades[upgrade.id] ?? 0;
  // Confere tudo de novo: o botão pode estar desatualizado.
  if (save.coins < cost || level >= upgrade.maxLevel || metaLockedReason(upgrade, save.upgrades)) return;
  save.coins -= cost;
  save.upgrades[upgrade.id] = level + 1;
  writeSave(save);
  audio.resume();
  audio.play('coin');
  ui.renderDojo(save, buyUpgrade, upgrade.id);
  ui.renderAuras(save, pickAura); // uma faixa nova pode abrir uma cor
}

// ---------- Guarda-roupa (skins) ----------

const wardrobe = { hero: null, skinId: null }; // herói e traje que a loja está mostrando

function openSkins(heroId = wardrobe.hero ?? save.selectedHero) {
  if (heroId !== wardrobe.hero) {
    wardrobe.hero = heroId;
    wardrobe.skinId = equippedSkin(save, heroId)?.id ?? null; // abre mostrando o que o herói veste
  }
  ui.renderSkins(save, wardrobe, { onHero: openSkins, onSelect: selectSkin, onBuy: buyOneSkin, onEquip: equipOneSkin });
  ui.show('skins');
}

function selectSkin(skinId) {
  wardrobe.skinId = skinId;
  openSkins();
}

function buyOneSkin(skinId) {
  if (!buySkin(save, skinId).ok) return;
  equipSkin(save, wardrobe.hero, skinId); // comprou, já veste
  writeSave(save);
  audio.resume();
  audio.play('coin');
  openSkins();
}

function equipOneSkin(skinId) {
  equipSkin(save, wardrobe.hero, skinId);
  writeSave(save);
  openSkins();
}

let codexTab = 'evolucoes';

function openCodex() {
  ui.renderCodex(save, codexTab);
  ui.show('codex');
}

/** "Ficha do herói" no menu: abre a enciclopédia na aba Heróis, já no herói escolhido. */
function openHeroSheet() {
  codexTab = 'herois';
  ui.show('codex');
  ui.renderCodex(save, codexTab, { focusHero: save.selectedHero });
}

let currentRankingScope = 'local';
let rankingFilter = { mapId: '', threat: '' }; // filtros da aba do mundo

async function openRanking(scope = 'local') {
  const request = ++rankingRequest;
  currentRankingScope = scope;
  ui.setRankingTabs(scope, online.enabled);
  ui.setRankingFilters(scope, rankingFilter);
  ui.renderTotals(save);
  ui.show('ranking');

  if (scope === 'local') {
    const entries = await leaderboard.top();
    if (request === rankingRequest) ui.renderRanking(entries);
    return;
  }
  ui.renderRanking([], 'Carregando o ranking do mundo…');
  try {
    const entries = await online.top({ scope, ...rankingFilter });
    if (request === rankingRequest) ui.renderRanking(entries);
  } catch {
    if (request !== rankingRequest) return;
    ui.setRankingTabs('local', online.enabled);
    ui.renderRanking(await leaderboard.top(), 'Sem conexão com o ranking do mundo. Mostrando o do aparelho.');
  }
}

// ---------- Partida ----------

const haptics = createHaptics(globalThis.navigator);

let lastChallenge = false; // a última partida foi o desafio da semana (para o "Jogar de novo")

function startRun() {
  beginRun(currentMap());
}

/** Desafio da semana: sempre em Asakusa e sem Ameaça, com as regras da semana (js/desafio.js). */
function startChallenge() {
  beginRun(mapById(CHALLENGE_MAP), { challenge: challengeOfWeek() });
}

function beginRun(map, options = {}) {
  lastChallenge = Boolean(options.challenge);
  const hero = HEROES.find((h) => h.id === save.selectedHero) ?? HEROES[0];
  renderer.map = map;
  game = new Game(
    hero,
    save,
    {
      onLevelUp: handleLevelUp,
      onGameOver: handleGameOver,
      onSound: (name, value) => {
        audio.play(name, value);
        if (name === 'hurt') haptics.hurt();
      },
    },
    map,
    options,
  );
  game.spriteId = heroSpriteId(save, hero.id); // skin vestida (ou o próprio herói)
  game.auraColor = auraColor(save, hero); // cor do anel embaixo do herói, escolhida no Dojo
  liveAchievements = [];
  achievementClock = 0;
  audio.resume();
  audio.startMusic('battle', map.id);
  audio.startAmbience(map.id);
  input.reset();
  ui.hideScreens();
  ui.setHudVisible(true);
  ui.setHudChallenge(options.challenge ?? null);
}

function handleLevelUp(choices) {
  ui.showLevelUp(
    choices,
    (choice) => {
      game.applyChoice(choice);
      // Se subiu mais de um nível de uma vez, o Game já abriu a próxima escolha.
      if (game.state === 'playing') ui.hideScreens();
    },
    { rerolls: game.rerolls, onReroll: () => game.rerollChoices() }, // Mestre das Cartas (Dojo)
  );
}

async function handleGameOver(result) {
  audio.resume(); // pode ter vindo de "Desistir" com o som pausado
  audio.startMusic('menu');
  audio.stopAmbience();
  ui.setHudVisible(false);
  save.coins += result.coinsEarned;
  save.runs += 1;
  addRunToTotals(save, result);
  addRunToHeroStats(save, result);
  save.bestTime = Math.max(save.bestTime, result.time);
  if (result.challenge) {
    // Desafio: tem recorde próprio da semana e não abre mapa nem Ameaça (as regras mudam a dificuldade).
    const challenge = challengeOfWeek();
    result.challengeName = challenge.name;
    result.challengeBonus = challenge.id === result.challenge ? applyChallengeRun(save, result) : 0;
    result.challengeBest = save.challenge?.best ?? Math.floor(result.time);
    save.coins += result.challengeBonus;
  } else if (!result.test || mapById(result.mapId).test) {
    save.bestTimeByMap[result.mapId] = Math.max(save.bestTimeByMap[result.mapId] ?? 0, Math.floor(result.time));
  }
  if (result.victory && !result.challenge && (!result.test || mapById(result.mapId).test)) {
    save.wins[result.mapId] = true;
    save.threatCleared = Math.max(save.threatCleared ?? -1, result.threat ?? 0); // abre o próximo nível de Ameaça
    if (!mapById(result.mapId).test) save.heroWins[result.heroId] = true;
  }
  for (const id of result.evolutions ?? []) save.evolutions[id] = true;
  // Missões diárias: o Pátio da Academia e as partidas com chefe chamado no ?dev são teste e não contam.
  result.missionsDone = result.test ? [] : applyRunToMissions(save, result);
  // Conquistas: também não contam nos testes.
  // As que já saíram durante a partida entram na lista sem pagar de novo.
  result.achievementsDone = [...liveAchievements, ...(result.test ? [] : checkAchievements(save, runFromResult(result)))];
  liveAchievements = [];
  writeSave(save);
  recordRun(result);

  const score = scoreFor(result);
  lastRunDate = new Date().toISOString();
  const entry = {
    name: save.playerName || 'Anônimo',
    heroId: result.heroId,
    time: Math.floor(result.time),
    kills: result.kills,
    level: result.level,
    victory: result.victory,
    score,
    date: lastRunDate,
    mapId: result.mapId,
    threat: result.threat ?? 0,
  };
  // Partidas de desafio têm regras próprias e as de teste no ?dev trapaceiam: nenhuma entra nos rankings do mapa.
  const devRun = result.test && !mapById(result.mapId).test; // chefe chamado com a tecla B no ?dev
  const position = result.challenge || devRun ? null : await leaderboard.submit(entry);
  lastOnlineId = null;
  const toWorld = online.enabled && !result.test && !result.challenge;
  ui.showGameOver(result, score, position, save.playerName, toWorld);
  // Mapas de teste e desafios não vão para o ranking do mundo.
  if (toWorld) sendToWorld(entry);
}

/** Envia a partida ao ranking do mundo sem travar a tela: se falhar, fica só no aparelho. */
async function sendToWorld(entry) {
  try {
    const { id, rank, weekRank } = await online.submit(entry);
    lastOnlineId = id;
    const top10 = weekRank <= 10 ? ' · 🎉 Top 10 da semana!' : '';
    ui.setWorldRank(`${rank}º do mundo · ${weekRank}º da semana${top10}`);
    // O jogador pode ter digitado outro nome enquanto a partida era enviada.
    const typed = save.playerName || 'Anônimo';
    if (typed !== entry.name) online.rename(id, typed).catch(() => {});
  } catch {
    ui.setWorldRank('sem conexão, ficou só no aparelho');
  }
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

// ---------- Cores (modo para daltonismo) ----------

function applyColorMode() {
  const mode = setColorMode(save.colorMode);
  document.body.classList.toggle('colorblind', mode === 'daltonismo');
  $('btn-colors').textContent = `Cores: ${COLOR_MODES[mode].label}`;
  $('btn-colors').setAttribute('aria-pressed', String(mode === 'daltonismo'));
}

function toggleColorMode() {
  save.colorMode = nextColorMode(save.colorMode);
  writeSave(save);
  applyColorMode();
}

// ---------- Joystick fixo (só em tela de toque) ----------

const isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
document.body.classList.toggle('touch', isTouch);

function applyJoystick() {
  input.fixed = isTouch && save.fixedJoystick;
  $('btn-joystick').textContent = save.fixedJoystick ? 'Joystick: fixo' : 'Joystick: livre';
  $('btn-joystick').setAttribute('aria-pressed', String(save.fixedJoystick));
}

function toggleJoystick() {
  save.fixedJoystick = !save.fixedJoystick;
  writeSave(save);
  applyJoystick();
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
$('btn-joystick').addEventListener('click', toggleJoystick);
$('btn-colors').addEventListener('click', toggleColorMode);
document.getElementById('btn-start').addEventListener('click', startRun);
$('btn-challenge').addEventListener('click', startChallenge);
document.getElementById('btn-dojo').addEventListener('click', openDojo);
document.getElementById('btn-skins').addEventListener('click', openSkins);
document.getElementById('btn-ranking').addEventListener('click', () => openRanking());
document.getElementById('btn-missions').addEventListener('click', () => {
  ui.renderMissions(save);
  ui.renderAchievements(save);
  writeSave(save); // guarda as missões sorteadas para hoje
  ui.show('missions');
});
document.getElementById('btn-codex').addEventListener('click', openCodex);
$('btn-news').addEventListener('click', () => {
  ui.renderNews(save); // mostra o selo "nova" antes de marcar como visto
  markNewsSeen(save);
  writeSave(save);
  ui.setNewsBadge(save);
  ui.show('news');
});
document.getElementById('btn-hero-sheet').addEventListener('click', openHeroSheet);
ui.bindTabKeys($('codex-tabs'));
ui.bindTabKeys($('ranking-tabs'));
$('codex-tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]')?.dataset.tab;
  if (!tab) return;
  codexTab = tab;
  ui.renderCodex(save, tab);
});
$('ranking-filters').addEventListener('change', () => {
  rankingFilter = { mapId: $('rank-map').value, threat: $('rank-threat').value };
  openRanking(currentRankingScope);
});
$('ranking-tabs').addEventListener('click', (event) => {
  const scope = event.target.closest('[data-scope]')?.dataset.scope;
  if (scope) openRanking(scope);
});
// Jogar de novo repete o mesmo tipo de partida: desafio volta ao desafio.
document.getElementById('btn-again').addEventListener('click', () => (lastChallenge ? startChallenge() : startRun()));
document.getElementById('btn-menu').addEventListener('click', openMenu);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-quit').addEventListener('click', () => game?.finish(false));
document.getElementById('btn-ult').addEventListener('click', () => game?.useUltimate());
document.querySelectorAll('[data-back]').forEach((button) => button.addEventListener('click', openMenu));

document.getElementById('player-name').addEventListener('change', (event) => {
  save.playerName = apelidoLimpo(event.target.value);
  event.target.value = save.playerName;
  writeSave(save);
  if (lastRunDate) leaderboard.rename(lastRunDate, save.playerName || 'Anônimo');
  if (lastOnlineId) online.rename(lastOnlineId, save.playerName || 'Anônimo').catch(() => {});
});

window.addEventListener('keydown', (event) => {
  if (event.target.tagName === 'INPUT' || event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === 'm') toggleMuted();
  if (key === 'f') toggleFps();
  // Só com ?dev no endereço: chama um chefe perto do herói. A partida deixa de contar para ranking e progresso.
  if (key === 'b' && DEV_MODE && game?.state === 'playing') game.summonBossForTest();
});

// ---------- Contador de FPS (tecla F) ----------

const fps = { frames: 0, elapsed: 0 };

function applyFps() {
  $('hud-fps').classList.toggle('hidden', !save.showFps);
}

function toggleFps() {
  save.showFps = !save.showFps;
  writeSave(save);
  applyFps();
}

/** Conta quadros e atualiza o número duas vezes por segundo. */
function countFps(seconds) {
  if (!save.showFps) return;
  fps.frames++;
  fps.elapsed += seconds;
  if (fps.elapsed < 0.5) return;
  const value = Math.round(fps.frames / fps.elapsed);
  const label = $('hud-fps');
  const level = qualityGovernor.current.id;
  label.textContent = level === 'alta' ? `${value} FPS` : `${value} FPS · qualidade ${level === 'media' ? 'média' : level}`;
  label.classList.toggle('low', value < 45);
  fps.frames = 0;
  fps.elapsed = 0;
}

input.onUltimate = () => game?.useUltimate();
input.onPause = togglePause;
input.onEmote = (code) => {
  const emote = EMOTES.list.find((e) => e.key === code);
  if (emote) game?.playEmote(emote.id);
};
// Botões de emote na tela (celular)
const emoteBar = document.getElementById('emote-bar');
document.getElementById('btn-emote').addEventListener('click', () => emoteBar.classList.toggle('hidden'));
for (const emote of EMOTES.list) {
  const button = document.createElement('button');
  button.className = 'emote-btn';
  button.setAttribute('aria-label', emote.label);
  button.innerHTML = `<img src="${EMOTES.path}/${emote.icon}.png" alt="" draggable="false">`;
  button.addEventListener('click', () => {
    game?.playEmote(emote.id);
    emoteBar.classList.add('hidden');
  });
  emoteBar.append(button);
}

// Pausa sozinho se o jogador trocar de aba ou bloquear o celular.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game?.state === 'playing') togglePause();
});

// ---------- Laço do jogo ----------

let last = performance.now();
let idleTime = 0;

let lastError = '';

/** Confere as conquistas duas vezes por segundo durante a partida e avisa as que saírem. */
function checkLiveAchievements(dt) {
  if (game.state !== 'playing' || game.map.test || game.devBosses > 0) return;
  achievementClock += dt;
  if (achievementClock < 0.5) return;
  achievementClock = 0;
  const unlocked = checkAchievements(save, runSnapshot(game), { live: true });
  if (unlocked.length === 0) return;
  liveAchievements.push(...unlocked);
  writeSave(save);
  for (const achievement of unlocked) ui.showAchievementToast(achievement);
}

const qualityGovernor = new QualityGovernor(); // baixa a resolução e as partículas se o aparelho pesar

function frame(now) {
  // Agenda o próximo quadro antes de tudo: se algo der erro, o jogo não congela de vez.
  requestAnimationFrame(frame);
  const realDt = (now - last) / 1000;
  const dt = Math.min(0.05, realDt); // limita o passo se a aba travar
  last = now;
  countFps(realDt);
  const quality = qualityGovernor.sample(realDt);
  if (quality) renderer.setQuality?.(quality);

  try {
    if (game) {
      game.view.width = renderer.worldWidth ?? renderer.width; // em modo retrato o mundo visível é maior que a tela
      game.view.height = renderer.worldHeight ?? renderer.height;
      game.update(dt, input);
      audio.setIntensity(game.progress);
      renderer.render(game, input, game.state === 'playing' ? dt : 0);
      if (game.state !== 'over') ui.updateHud(game);
      checkLiveAchievements(dt);
    } else {
      // O menu principal é opaco: desenhar o mapa atrás dele só gastaria o quadro à toa.
      if (!ui.menuCoversGame()) {
        idleTime += dt;
        renderer.renderIdle(idleTime, dt);
      }
    }
  } catch (error) {
    // Mostra cada erro diferente uma vez só, para não encher o console a 60 por segundo.
    if (error.message !== lastError) console.error('Erro no quadro do jogo:', error);
    lastError = error.message;
  }
}

renderer.map = currentMap();
applyMuted();
applyFps();
applyJoystick();
applyColorMode();
openMenu();
preloadArt(); // ícones e retratos baixam já, para as cartas não aparecerem vazias
registerOffline();

/** Liga o service worker (sw.js): depois da primeira visita, o jogo abre sem internet. */
function registerOffline() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}), { once: true });
}
requestAnimationFrame(frame);
