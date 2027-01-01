// Menus, HUD e telas em HTML. O canvas cuida só do jogo em si.

import {
  ABILITY_ART,
  dojoBelt,
  DOJO_BELTS,
  ENEMIES,
  EVOLUTIONS,
  HEROES,
  MAPS,
  WIP_MAPS,
  META_BRANCHES,
  META_UPGRADES,
  PASSIVES,
  RUN,
  SKIN_RARITIES,
  SPRITES,
  THREAT,
  WEAPONS,
  WEAPON_ART,
  YOKAI_SPRITES,
  isMapUnlocked,
  metaLockedReason,
  metaUpgradeCost,
} from './config.js';
import { LORE_ENEMIES, LORE_HEROES, LORE_MAPS, LORE_PASSIVES, LORE_WEAPONS, LORE_WORLD } from './lore.js';
import { equippedSkin, heroSpriteId, ownsSkin, skinCount, skinPrice, skinsOfHero } from './skins.js';
import { upgradeLevel } from './storage.js';
import { MenuStage } from './menu-stage.js';
import { formatPlayTime, formatTime, nextTabIndex } from './utils.js';
import { missionRows, secondsToReset } from './missoes.js';
import { ACHIEVEMENTS, achievementRows } from './conquistas.js';
import { NEWS, NEWS_URL, newsDate, unseenNews } from './novidades.js';
import { CHALLENGE_WIN_BONUS, challengeOfWeek } from './desafio.js';
import { AURAS, isAuraUnlocked, selectedAura } from './auras.js';

const $ = (id) => document.getElementById(id);

/** Com `?dev` no endereço, o menu mostra também os mapas em obras (WIP_MAPS), para testar antes da arte. */
const DEV = typeof window !== 'undefined' && new URL(window.location.href).searchParams.has('dev');
const menuMaps = () => (DEV ? [...MAPS, ...WIP_MAPS] : MAPS);

const SCREENS = ['menu', 'dojo', 'skins', 'codex', 'missions', 'news', 'ranking', 'levelup', 'pause', 'gameover'];

/** Ícone de uma arma (renderizado no Blender). Se o arquivo não existir, o ícone some e o resto fica igual. */
function weaponIcon(id, folder = WEAPON_ART.iconPath) {
  const img = document.createElement('img');
  img.className = 'icon';
  img.alt = '';
  img.draggable = false;
  img.addEventListener('error', () => img.remove());
  img.src = `${folder}/${id}.png`;
  return img;
}

/** Cria um elemento com classe e texto (textContent: nada vira HTML por acidente). */
/** Números de um herói para a ficha dele (partidas, vitórias, abates, tempo jogado, recordes). */
function heroNumbers(stats) {
  const list = el('dl', 'hero-numbers');
  if (!stats?.runs) {
    list.append(el('dt', '', 'Partidas'), el('dd', '', 'nenhuma ainda'));
    return list;
  }
  const rows = [
    ['Partidas', stats.runs.toLocaleString('pt-BR')],
    ['Vitórias', stats.wins.toLocaleString('pt-BR')],
    ['Abates', stats.kills.toLocaleString('pt-BR')],
    ['Tempo jogado', formatPlayTime(stats.seconds)],
    ['Melhor tempo', formatTime(stats.bestTime)],
    ['Maior nível', String(stats.bestLevel)],
  ];
  for (const [label, value] of rows) list.append(el('dt', '', label), el('dd', '', value));
  return list;
}

function el(tag, className, text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Barras da ficha do herói: rótulo, atributo e se mais é melhor (+1) ou menos é melhor (-1, como a recarga). */
const STAT_ROWS = [
  { label: 'Vida', key: 'maxHp', better: 1, format: (v) => String(v) },
  { label: 'Velocidade', key: 'speed', better: 1, format: (v) => String(v) },
  { label: 'Dano', key: 'damage', better: 1, format: (v) => `×${v}` },
  { label: 'Alcance', key: 'area', better: 1, format: (v) => `×${v}` },
  { label: 'Ritmo', key: 'cooldown', better: -1, format: (v) => `×${(1 / v).toFixed(2)}` },
];

const statValue = (hero, row) => (row.better > 0 ? hero.stats[row.key] : 1 / hero.stats[row.key]);

const KIND_LABEL = { weapon: 'Arma', passive: 'Passiva', reward: 'Recompensa', evolution: 'Evolução', chest: 'Baú dourado' };

export class UI {
  constructor() {
    this.hudCache = {};
    this.stage = new MenuStage();
    this.stageHero = null;
  }

  // ---------- Navegação ----------

  show(name) {
    const wasHidden = $(`screen-${name}`).classList.contains('hidden');
    for (const screen of SCREENS) $(`screen-${screen}`).classList.toggle('hidden', screen !== name);
    if (wasHidden && this.shownOnce) this.focusTitle(name);
    this.shownOnce = true;
    // O palco só anima enquanto o menu ou a enciclopédia estão na tela.
    if (name === 'menu' || name === 'codex' || name === 'skins') this.stage.start();
    else this.stage.stop();
  }

  /**
   * Leva o foco ao título da tela que abriu: quem usa leitor de tela ouve onde está, e o Tab
   * começa dali. Nunca num botão, para um Espaço segurado (especial) não escolher uma carta sozinho.
   */
  focusTitle(name) {
    const title = $(`screen-${name}`).querySelector('h1, h2');
    if (!title) return;
    title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  }

  /** Setas, Home e End trocam de aba dentro de uma fileira com role="tablist". */
  bindTabKeys(list) {
    list.addEventListener('keydown', (event) => {
      const tabs = [...list.querySelectorAll('[role="tab"]')].filter((tab) => !tab.classList.contains('hidden'));
      const next = nextTabIndex(tabs.indexOf(document.activeElement), tabs.length, event.key);
      if (next < 0) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  }

  /** Só a aba escolhida entra no Tab; as outras se alcançam pelas setas. */
  markTabs(list, isSelected) {
    for (const tab of list.children) {
      const selected = isSelected(tab);
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected ? '0' : '-1');
    }
  }

  /** Menu, Dojo, Enciclopédia e Ranking cobrem a tela toda, então o canvas do jogo não precisa ser desenhado. */
  menuCoversGame() {
    return ['menu', 'dojo', 'skins', 'codex', 'missions', 'news', 'ranking'].some(
      (name) => !$(`screen-${name}`).classList.contains('hidden'),
    );
  }

  hideScreens() {
    for (const screen of SCREENS) $(`screen-${screen}`).classList.add('hidden');
  }

  /** Aviso de conquista no alto da tela, por uns 3 segundos. Vários seguidos ficam empilhados. */
  showAchievementToast(achievement) {
    const toast = el('div', 'achievement-toast');
    toast.append(el('strong', '', `🏆 ${achievement.name}`), el('span', '', `+${achievement.reward} moedas`));
    $('achievement-toasts').append(toast);
    setTimeout(() => toast.classList.add('leaving'), 2800);
    setTimeout(() => toast.remove(), 3300);
  }

  setHudVisible(visible) {
    $('hud').classList.toggle('hidden', !visible);
    this.hudCache = {};
  }

  /** Selo do desafio no HUD (kanji e nome), para lembrar que a partida tem regras próprias. */
  setHudChallenge(challenge) {
    const badge = $('hud-challenge');
    badge.classList.toggle('hidden', !challenge);
    badge.textContent = challenge ? `${challenge.kanji} Desafio` : '';
    badge.title = challenge ? `Desafio da semana: ${challenge.name}` : '';
    badge.setAttribute('aria-label', challenge ? `Desafio da semana: ${challenge.name}` : '');
  }

  // ---------- Menu principal ----------

  renderMenu(save, onSelectHero, onSelectMap, onThreat = () => {}) {
    $('menu-coins').textContent = save.coins;
    const missions = missionRows(save);
    const missionsDone = missions.filter((mission) => mission.done).length;
    $('missions-badge').textContent = `${missionsDone}/${missions.length}`;
    $('missions-badge').classList.toggle('complete', missionsDone === missions.length);
    const hero = HEROES.find((h) => h.id === save.selectedHero) ?? HEROES[0];
    const chosen = menuMaps().find((m) => m.id === save.selectedMap);
    const map = chosen && isMapUnlocked(chosen, save.wins) ? chosen : MAPS[0];
    const menu = $('screen-menu');
    menu.style.setProperty('--hero-color', hero.color);
    menu.style.setProperty('--map-color', map.palette.accent);
    $('menu-bg').style.backgroundImage = `url(assets/maps/fundo/${map.id}.jpg)`;
    document.documentElement.style.setProperty('--menu-bg', `url(${new URL(`assets/maps/fundo/${map.id}.jpg`, document.baseURI).href})`); // endereço completo: dentro do CSS um caminho relativo procuraria em css/. Dojo, Enciclopédia e Ranking usam o mesmo fundo // já desfocado no arquivo: blur em CSS seria caro

    this.stage.clear();
    const stageCanvas = $('stage-canvas');
    this.stage.add({ canvas: stageCanvas, kind: 'hero', id: heroSpriteId(save, hero.id), follow: true });
    if (this.stageHero !== hero.id) {
      // Herói novo: reinicia a animação de entrada do palco.
      stageCanvas.style.animation = 'none';
      void stageCanvas.offsetWidth;
      stageCanvas.style.animation = '';
    }
    this.stageHero = hero.id;

    $('stage-role').textContent = hero.role;
    $('stage-title').textContent = hero.name;
    $('hero-desc').textContent = hero.description;

    $('hero-stats').replaceChildren(
      ...STAT_ROWS.map((row) => {
        const best = Math.max(...HEROES.map((h) => statValue(h, row)));
        const share = statValue(hero, row) / best;
        const line = el('div', 'stat');
        const fill = el('i');
        fill.style.width = `${Math.round(30 + 70 * share)}%`;
        const bar = el('span', 'bar');
        bar.append(fill);
        line.append(el('b', '', row.label), bar, el('em', '', row.format(hero.stats[row.key])));
        return line;
      }),
    );

    const weapon = WEAPONS[hero.weapon];
    const gear = (kind, name, text, icon) => {
      const box = el('div', 'gear-item');
      if (icon) box.append(weaponIcon(icon));
      const body = el('div');
      body.append(el('small', '', kind), el('strong', '', name), el('p', '', text));
      box.append(body);
      return box;
    };
    $('hero-gear').replaceChildren(
      gear('Arma inicial', weapon.name, weapon.description, hero.weapon),
      gear('Especial · Kizuna', hero.ultimate.name, `Dano ${hero.ultimate.damage} em todos os yokais na tela.`),
    );

    // Retratos: cada herói aparece animado, o escolhido acende na cor dele.
    $('hero-list').replaceChildren(
      ...HEROES.map((entry) => {
        const button = el('button', 'portrait');
        button.setAttribute('role', 'radio');
        button.setAttribute('aria-checked', String(entry.id === hero.id));
        button.style.setProperty('--hero-color', entry.color);
        button.classList.toggle('selected', entry.id === hero.id);
        const face = el('canvas');
        face.width = face.height = 160;
        button.append(face, el('span', 'portrait-name', entry.name.split(' ')[0]), el('span', 'portrait-role', entry.role));
        this.stage.add({ canvas: face, kind: 'hero', id: heroSpriteId(save, entry.id), crop: [0.22, 0.05, 0.56, 0.56], dir: 2 });
        button.addEventListener('click', () => onSelectHero(entry.id));
        return button;
      }),
    );
    this.renderThreat(save, onThreat);
    this.renderMaps(save, onSelectMap);
  }

  // ---------- Guarda-roupa ----------

  /**
   * Loja de trajes: heróis à esquerda, o traje escolhido em tamanho grande no centro e a lista de trajes à direita.
   * Clicar num traje só mostra ele; o botão do centro compra ou veste.
   */
  renderSkins(save, view, { onHero, onSelect, onBuy, onEquip }) {
    const hero = HEROES.find((h) => h.id === view.hero) ?? HEROES[0];
    $('skins-coins').textContent = save.coins;
    const { owned, total } = skinCount(save);
    $('skins-progress-fill').style.width = `${(owned / total) * 100}%`;
    $('skins-progress-text').textContent = `${owned}/${total} trajes`;

    const original = { id: null, name: 'Uniforme original', rarity: null, description: hero.description };
    const list = [original, ...skinsOfHero(hero.id)];
    const selected = list.find((s) => s.id === view.skinId) ?? original;
    const wearing = equippedSkin(save, hero.id);
    const have = (skin) => skin.id === null || ownsSkin(save, skin.id);
    const spriteOf = (skin) => (skin.id ? `${hero.id}/skins/${skin.id}` : hero.id);
    const rarityOf = (skin) => (skin.rarity ? SKIN_RARITIES[skin.rarity] : null);

    this.stage.clear();

    // Heróis
    $('skins-heroes').replaceChildren(
      ...HEROES.map((entry) => {
        const button = el('button', 'skins-hero');
        button.classList.toggle('selected', entry.id === hero.id);
        button.style.setProperty('--hero-color', entry.color);
        const face = el('canvas');
        face.width = face.height = 120;
        this.stage.add({ canvas: face, kind: 'hero', id: heroSpriteId(save, entry.id), crop: [0.22, 0.05, 0.56, 0.56], dir: 2 });
        button.append(face, el('span', '', entry.name.split(' ')[0]));
        button.addEventListener('click', () => onHero(entry.id));
        return button;
      }),
    );

    // Traje em destaque
    const rarity = rarityOf(selected);
    const stage = $('skins-stage');
    stage.style.setProperty('--rarity', rarity?.color ?? hero.color);
    stage.dataset.rarity = selected.rarity ?? 'padrao';
    $('skins-rarity').textContent = rarity?.name ?? 'Padrão';
    $('skins-name').textContent = selected.name;
    $('skins-desc').textContent = selected.description;
    const tags = [];
    if (wearing?.id === selected.id || (!wearing && selected.id === null)) tags.push('Vestindo');
    else if (have(selected)) tags.push('Você tem');
    $('skins-tags').textContent = tags.join(' · ');
    this.stage.add({ canvas: $('skins-preview'), kind: 'hero', id: spriteOf(selected), follow: true });

    const action = $('skins-action');
    const clone = action.cloneNode(false);
    action.replaceWith(clone);
    const isOn = (wearing?.id ?? null) === selected.id;
    if (isOn) {
      clone.textContent = 'Vestindo';
      clone.disabled = true;
    } else if (have(selected)) {
      clone.textContent = 'Vestir';
      clone.addEventListener('click', () => onEquip(selected.id));
    } else {
      const price = skinPrice(selected);
      clone.textContent = `Comprar · ${price}`;
      clone.disabled = save.coins < price;
      clone.title = save.coins < price ? `Faltam ${price - save.coins} moedas` : '';
      clone.addEventListener('click', () => onBuy(selected.id));
    }

    // Lista de trajes
    $('skins-list').replaceChildren(
      ...list.map((skin) => {
        const r = rarityOf(skin);
        const tile = el('button', 'skin-tile');
        tile.style.setProperty('--rarity', r?.color ?? hero.color);
        tile.classList.toggle('selected', skin.id === selected.id);
        tile.classList.toggle('locked', !have(skin));
        tile.classList.toggle('on', (wearing?.id ?? null) === skin.id);
        tile.dataset.rarity = skin.rarity ?? 'padrao';
        const thumb = el('canvas');
        thumb.width = thumb.height = 120;
        this.stage.add({ canvas: thumb, kind: 'hero', id: spriteOf(skin), crop: [0.12, 0.02, 0.76, 0.76], dir: 1 });
        const status = (wearing?.id ?? null) === skin.id ? '✓ vestindo' : have(skin) ? 'seu' : `${skinPrice(skin)}`;
        const body = el('span', 'skin-tile-body');
        body.append(el('b', '', skin.name), el('small', '', r?.name ?? 'Padrão'));
        tile.append(thumb, body, el('em', have(skin) ? 'owned' : 'price', status));
        tile.addEventListener('click', () => onSelect(skin.id));
        return tile;
      }),
    );
  }

  /** Seletor de Ameaça: mais difícil e mais moedas. O próximo nível só abre depois de vencer no atual. */
  renderThreat(save, onThreat) {
    const level = Math.min(save.threat ?? 0, THREAT.max);
    const limit = Math.min(THREAT.max, (save.threatCleared ?? -1) + 1);
    const box = $('hero-threat');
    const less = el('button', 'btn threat-step', '‹');
    const more = el('button', 'btn threat-step', '›');
    less.disabled = level <= 0;
    more.disabled = level >= limit;
    less.setAttribute('aria-label', 'Menos ameaça');
    more.setAttribute('aria-label', 'Mais ameaça');
    less.addEventListener('click', () => onThreat(-1));
    more.addEventListener('click', () => onThreat(1));
    const pips = el('span', 'pips');
    for (let i = 0; i < THREAT.max; i++) pips.append(el('i', i < level ? 'on' : i < limit ? 'open' : ''));
    const info = el('div', 'threat-info');
    info.append(el('small', '', 'Ameaça'), el('strong', '', `${level} · ${THREAT.names[level]}`), pips);
    const detail =
      level === 0
        ? 'Jogo normal.'
        : `Yokais +${Math.round(THREAT.hp * level * 100)}% vida, +${Math.round(THREAT.damage * level * 100)}% dano · +${Math.round(THREAT.coins * level * 100)}% moedas.`;
    const hint = level >= limit && level < THREAT.max ? ` Vença na Ameaça ${level} para abrir a próxima.` : '';
    info.append(el('p', '', detail + hint));
    box.replaceChildren(less, info, more);
  }

  /** Cartas dos mapas, com a foto de cada um: o mapa trancado fica apagado e mostra o que falta para liberar. */
  renderMaps(save, onSelectMap) {
    $('map-list').replaceChildren(
      ...menuMaps().map((map) => {
        const unlocked = isMapUnlocked(map, save.wins);
        const best = save.bestTimeByMap?.[map.id];
        const card = el('button', 'map-card');
        card.classList.toggle('selected', unlocked && map.id === save.selectedMap);
        card.classList.toggle('locked', !unlocked);
        card.style.setProperty('--map-color', map.palette.accent);
        card.style.backgroundImage = `url(assets/maps/mini/${map.id}.jpg)`;
        card.disabled = !unlocked;
        if (map.rule) card.title = `Regra especial: ${map.rule.text}`;
        const lockedBy = map.unlock ? MAPS.find((m) => m.id === map.unlock.map)?.name : '';
        const info = el('div', 'map-info');
        info.append(
          el('span', 'city', map.city),
          el('h3', '', map.name),
          el(
            'p',
            'state',
            map.wip
              ? '🚧 Em obras: prévia sem arte'
              : unlocked
                ? best
                  ? `Melhor tempo: ${formatTime(best)}`
                  : 'Ainda sem recorde'
                : `🔒 Vença em ${lockedBy}`,
          ),
        );
        card.append(info);
        card.addEventListener('click', () => onSelectMap(map.id));
        return card;
      }),
    );
  }

  // ---------- Dojo ----------

  /** Cores de aura no Dojo: as abertas para escolher, as outras com a faixa que falta. */
  renderAuras(save, onChoose) {
    const hero = HEROES.find((h) => h.id === save.selectedHero) ?? HEROES[0];
    const current = selectedAura(save);
    $('aura-list').replaceChildren(
      ...AURAS.map((aura) => {
        const open = isAuraUnlocked(save, aura);
        const chosen = aura.id === current.id;
        const button = el('button', `aura${chosen ? ' selected' : ''}`);
        button.type = 'button';
        button.setAttribute('role', 'radio');
        button.setAttribute('aria-checked', String(chosen));
        button.style.setProperty('--aura', aura.color ?? hero.color);
        button.disabled = !open;
        const belt = DOJO_BELTS[aura.belt];
        button.title = open ? aura.name : `Abre na ${belt.name}`;
        button.setAttribute('aria-label', open ? aura.name : `${aura.name}, abre na ${belt.name}`);
        button.append(el('i'), el('span', '', open ? aura.name : `🔒 ${belt.name.replace('Faixa ', '')}`));
        if (open) button.addEventListener('click', () => onChoose(aura.id));
        return button;
      }),
    );
  }

  renderDojo(save, onBuy, justBought = null) {
    $('dojo-coins').textContent = save.coins;
    const levels = save.upgrades;
    const owned = META_UPGRADES.reduce((sum, u) => sum + (levels[u.id] ?? 0), 0);
    const total = META_UPGRADES.reduce((sum, u) => sum + u.maxLevel, 0);
    $('dojo-progress-fill').style.width = `${(owned / total) * 100}%`;
    const belt = dojoBelt(owned / total);
    $('dojo-progress-text').textContent = `${owned}/${total} níveis`;
    const beltEl = $('dojo-belt');
    beltEl.textContent = `${belt.kanji} ${belt.name}`;
    beltEl.style.setProperty('--belt', belt.color);

    $('dojo-list').replaceChildren(
      ...META_BRANCHES.map((branch) => {
        const section = el('section', 'dojo-branch');
        section.style.setProperty('--accent', branch.color);
        const head = el('header');
        const done = META_UPGRADES.filter((u) => u.branch === branch.id);
        const doneLevels = done.reduce((sum, u) => sum + (levels[u.id] ?? 0), 0);
        head.append(
          el('h3', '', branch.name),
          el('p', '', branch.description),
          el('span', 'branch-count', `${doneLevels}/${done.reduce((sum, u) => sum + u.maxLevel, 0)}`),
        );
        const grid = el('div', 'dojo-grid');
        grid.append(...done.map((upgrade) => this.dojoCard(upgrade, save, onBuy, justBought)));
        section.append(head, grid);
        return section;
      }),
    );
  }

  /** Uma melhoria do Dojo: ícone, nome, o que dá, pontinhos de nível e o botão de treino. */
  dojoCard(upgrade, save, onBuy, justBought) {
    const level = upgradeLevel(save, upgrade.id);
    const maxed = level >= upgrade.maxLevel;
    const cost = metaUpgradeCost(upgrade, level);
    const lockedReason = metaLockedReason(upgrade, save.upgrades);
    const card = el('div', 'card dojo');
    card.classList.toggle('maxed', maxed);
    card.classList.toggle('locked', Boolean(lockedReason));
    card.classList.toggle('bought', upgrade.id === justBought);

    if (upgrade.hero) {
      // A maestria mostra o retrato do herói (o sprite do jogo, recortado em CSS).
      const portrait = el('span', 'dojo-icon hero-icon');
      portrait.style.backgroundImage = `url(${SPRITES.path}/${upgrade.hero}/idle.png)`;
      portrait.style.setProperty('--hero-color', HEROES.find((h) => h.id === upgrade.hero)?.color ?? '#fff');
      card.append(portrait);
    } else {
      const icon = weaponIcon(upgrade.id, 'assets/sprites/dojo');
      icon.classList.add('dojo-icon');
      card.append(icon);
    }

    const body = el('div', 'dojo-body');
    const pips = el('span', 'pips');
    for (let i = 0; i < upgrade.maxLevel; i++) pips.append(el('i', i < level ? 'on' : ''));
    body.append(el('h3', '', upgrade.name), el('p', 'dojo-desc', upgrade.description), pips);
    card.append(body);

    const button = el('button', 'btn');
    if (maxed) button.textContent = 'Completo';
    else if (lockedReason) button.textContent = `🔒 ${lockedReason}`;
    else {
      button.textContent = `Treinar · ${cost}`;
      // Sem moedas suficientes: diz quanto falta, para o jogador saber se está perto.
      if (save.coins < cost) {
        const missing = cost - save.coins;
        button.append(el('small', 'dojo-missing', `faltam ${missing}`));
        // Leitor de tela: sem isso lê "25faltam 21", tudo grudado.
        button.setAttribute('aria-label', `Treinar por ${cost} moedas, faltam ${missing}`);
      }
    }
    button.disabled = maxed || Boolean(lockedReason) || save.coins < cost;
    button.addEventListener('click', () => onBuy(upgrade, cost));
    card.append(button);
    return card;
  }

  // ---------- Enciclopédia ----------

  /** Enciclopédia em abas. Evoluções ficam escondidas (???) até serem descobertas numa partida. */
  renderCodex(save, tab = 'evolucoes', { focusHero = null } = {}) {
    this.markTabs($('codex-tabs'), (button) => button.dataset.tab === tab);
    const taglines = {
      evolucoes: 'Leve uma arma ao nível máximo e escolha a passiva certa. A carta dourada aparece ao subir de nível.',
      armas: 'Todas as armas vêm do Kura, o arsenal da Academia Kizuna.',
      yokais: 'Regra dois da Academia: todo yokai foi alguma coisa antes.',
      mapas: 'Lugares onde o véu entre os mundos está fino.',
      herois: 'A turma da Academia Kizuna: a história de cada um e os números das suas partidas.',
      mundo: 'Como tudo começou.',
    };
    $('codex-tagline').textContent = taglines[tab];

    this.stage.clear();
    const entry = (tag, title, recipe, text, found = true, icon = null, folder = WEAPON_ART.iconPath, art = null) => {
      const card = document.createElement('div');
      card.className = `card codex${found ? ' found' : ''}`;
      card.dataset.kind = tag.split(' ')[0].toLowerCase(); // arma, virtude, evolução, yokai, mundo... colore a carta
      card.innerHTML = '<span class="tag"></span><h3></h3><p class="recipe"></p><p class="desc"></p>';
      card.querySelector('.tag').textContent = tag;
      card.querySelector('h3').textContent = title;
      card.querySelector('.recipe').textContent = recipe;
      card.querySelector('.desc').textContent = text;
      if (icon && found) card.prepend(weaponIcon(icon, folder));
      if (art) card.prepend(art);
      return card;
    };

    let cards = [];
    if (tab === 'evolucoes') {
      cards = EVOLUTIONS.map((evolution) => {
        const found = Boolean(save.evolutions?.[evolution.into]);
        const result = WEAPONS[evolution.into];
        return entry(
          'Evolução',
          found ? result.name : '???',
          `${WEAPONS[evolution.weapon].name} no nível máximo + ${PASSIVES[evolution.passive].name}`,
          found ? (LORE_WEAPONS[evolution.into] ?? result.description) : 'Ainda não descoberta.',
          found,
          evolution.into,
        );
      });
    } else if (tab === 'armas') {
      cards = Object.entries(WEAPONS)
        .filter(([, weapon]) => !weapon.evolved)
        .map(([id, weapon]) => entry('Arma', weapon.name, weapon.description, LORE_WEAPONS[id] ?? '', true, id));
      cards.push(
        ...Object.entries(PASSIVES).map(([id, passive]) =>
          entry('Virtude', passive.name, passive.description, LORE_PASSIVES[id] ?? '', true, id, ABILITY_ART.iconPath),
        ),
      );
    } else if (tab === 'yokais') {
      cards = Object.entries(ENEMIES).map(([id, enemy]) => {
        const art = this.codexArt('yokai', id);
        return entry(`Yokai ${enemy.glyph}`, enemy.name, '', LORE_ENEMIES[id] ?? '', true, null, undefined, art);
      });
    } else if (tab === 'mapas') {
      cards = MAPS.map((map) => {
        const art = el('div', 'codex-map');
        art.style.backgroundImage = `url(assets/maps/mini/${map.id}.jpg)`;
        const about = map.rule ? `${map.description} Regra especial: ${map.rule.text}` : map.description;
        return entry(map.city, map.name, about, LORE_MAPS[map.id] ?? '', true, null, undefined, art);
      });
    } else if (tab === 'herois') {
      cards = HEROES.map((hero) => {
        const card = entry(
          `${hero.role} ${hero.glyph}`,
          hero.name,
          hero.description,
          LORE_HEROES[hero.id] ?? '',
          true,
          null,
          undefined,
          this.codexArt('hero', hero.id),
        );
        card.style.setProperty('--hero-color', hero.color);
        card.dataset.hero = hero.id;
        card.append(heroNumbers(save.heroStats?.[hero.id]));
        if (hero.id === focusHero) card.classList.add('focus');
        return card;
      });
    } else {
      cards = [entry('Mundo', 'Fenda sobre o rio Sumida', '', LORE_WORLD)];
    }
    $('codex-list').replaceChildren(...cards);
    this.stage.start();
    if (focusHero) $('codex-list').querySelector(`[data-hero="${focusHero}"]`)?.scrollIntoView({ block: 'center' });
  }

  /** Canvas animado de um personagem para as cartas da enciclopédia (só yokais com arte ganham sprite). */
  codexArt(kind, id) {
    if (kind === 'yokai' && (!Object.hasOwn(YOKAI_SPRITES.scale, id) || YOKAI_SPRITES.pending?.includes(id))) return null;
    const canvas = el('canvas', 'codex-art');
    canvas.width = canvas.height = 192;
    this.stage.add({ canvas, kind, id, dir: 1 });
    return canvas;
  }

  // ---------- Ranking ----------

  /** Marca a aba escolhida e esconde as abas do mundo quando o ranking online está desligado. */
  setRankingTabs(scope, onlineEnabled) {
    for (const tab of $('ranking-tabs').children) tab.classList.toggle('hidden', tab.dataset.scope !== 'local' && !onlineEnabled);
    this.markTabs($('ranking-tabs'), (tab) => tab.dataset.scope === scope);
    $('ranking-tabs').classList.toggle('hidden', !onlineEnabled);
    $('ranking-tagline').textContent = onlineEnabled
      ? 'Seus melhores resultados e o ranking do mundo todo.'
      : 'Seus melhores resultados neste aparelho. O ranking do mundo todo vem em breve.';
  }

  /** Filtros de mapa e Ameaça: só fazem sentido no ranking do mundo. */
  setRankingFilters(scope, filter) {
    $('ranking-filters').classList.toggle('hidden', scope === 'local');
    $('rank-map').value = filter.mapId;
    $('rank-threat').value = filter.threat;
  }

  /** Missões diárias: uma linha por missão, com barra de progresso e a recompensa. */
  // ---------- Desafio da semana ----------

  /** Cartão do desafio no menu: nome, regras, quando troca e o melhor tempo desta semana. */
  renderChallenge(save, now = new Date()) {
    const challenge = challengeOfWeek(now);
    const record = save.challenge?.week === challenge.week ? save.challenge : null;
    const daysLeft = 8 - (now.getDay() || 7); // segunda = 7 dias até a próxima ... domingo = 1
    $('challenge-kanji').textContent = challenge.kanji;
    $('challenge-name').textContent = challenge.name;
    $('challenge-when').textContent = `Em Asakusa, sem Ameaça · ${daysLeft === 1 ? 'troca à meia-noite' : `troca em ${daysLeft} dias`}`;
    $('challenge-rules').replaceChildren(...challenge.rules.map((rule) => el('li', '', rule)));
    $('challenge-best').textContent = !record?.runs
      ? `Primeira vitória da semana: +${CHALLENGE_WIN_BONUS} moedas. Não vai para o ranking do mundo.`
      : `Melhor desta semana: ${formatTime(record.best)}${record.won ? ' · vencido ✓' : ` · vencer dá +${CHALLENGE_WIN_BONUS} moedas`}`;
    $('challenge-card').classList.toggle('won', Boolean(record?.won));
    return challenge;
  }

  // ---------- Novidades ----------

  /** Lista das atualizações, a mais nova primeiro. As que a pessoa ainda não tinha visto ganham o selo "nova". */
  renderNews(save) {
    $('news-link').href = NEWS_URL;
    const seen = save.newsSeen ?? '';
    $('news-list').replaceChildren(
      ...NEWS.map((entry) => {
        const item = el('li', 'news-entry');
        const head = el('div', 'news-head');
        head.append(el('h3', '', entry.title), el('time', 'news-date', newsDate(entry.id)));
        head.lastChild.setAttribute('datetime', entry.id);
        if (entry.id > seen) head.append(el('span', 'news-new', 'nova'));
        const list = el('ul');
        list.append(...entry.items.map((text) => el('li', '', text)));
        item.append(head, list);
        return item;
      }),
    );
  }

  /** Ponto no botão Novidades quando há atualização que a pessoa ainda não abriu. */
  setNewsBadge(save) {
    const count = unseenNews(save);
    $('news-badge').classList.toggle('hidden', count === 0);
    $('btn-news').setAttribute('aria-label', count ? `Novidades, ${count} ${count === 1 ? 'nova' : 'novas'}` : 'Novidades');
  }

  renderMissions(save, now = new Date()) {
    const left = secondsToReset(now);
    const hours = Math.floor(left / 3600);
    const minutes = Math.floor((left % 3600) / 60);
    $('missions-tagline').textContent =
      `Renovam em ${hours} h ${String(minutes).padStart(2, '0')} min, à meia-noite. As moedas entram na hora em que a missão fecha. Partidas no Pátio da Academia não contam.`;
    const amount = (mission, value) => (mission.metric === 'time' ? formatPlayTime(value) : value.toLocaleString('pt-BR'));
    $('missions-list').replaceChildren(
      ...missionRows(save, now).map((mission) => {
        const item = el('li', mission.done ? 'mission done' : 'mission');
        const head = el('div', 'mission-head');
        head.append(el('strong', '', mission.text), el('span', 'mission-reward', mission.done ? '✓ feita' : `+${mission.reward}`));
        const bar = el('div', 'mission-bar');
        bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', String(mission.goal));
        bar.setAttribute('aria-valuenow', String(mission.value));
        bar.setAttribute('aria-label', mission.text);
        const fill = el('span');
        fill.style.width = `${Math.round(mission.ratio * 100)}%`;
        bar.append(fill);
        item.append(head, bar, el('small', '', `${amount(mission, mission.value)} de ${amount(mission, mission.goal)}`));
        return item;
      }),
    );
  }

  /** Conquistas: as feitas primeiro, com a data; as que faltam ficam apagadas, com a recompensa. */
  renderAchievements(save) {
    const rows = achievementRows(save);
    const done = rows.filter((row) => row.date).length;
    $('achievements-tagline').textContent = `${done} de ${ACHIEVEMENTS.length} feitas. Cada uma paga moedas uma vez e fica para sempre.`;
    $('achievements-list').replaceChildren(
      ...rows.map((row) => {
        const item = el('li', row.date ? 'achievement done' : 'achievement');
        const head = el('div', 'mission-head');
        head.append(el('strong', '', row.name), el('span', 'mission-reward', row.date ? '✓' : `+${row.reward}`));
        const when = row.date ? `Feita em ${new Date(row.date).toLocaleDateString('pt-BR')}` : `${row.reward} moedas`;
        item.append(head, el('span', 'achievement-text', row.text), el('small', '', when));
        return item;
      }),
    );
  }

  /** Estatísticas totais do jogador, no alto da tela de ranking. */
  renderTotals(save) {
    const totals = save.totals ?? { kills: 0, seconds: 0, wins: 0, bosses: 0 };
    const rows = [
      ['Partidas', save.runs ?? 0],
      ['Vitórias', totals.wins],
      ['Abates', totals.kills.toLocaleString('pt-BR')],
      ['Chefes derrotados', totals.bosses],
      ['Tempo jogado', formatPlayTime(totals.seconds)],
    ];
    $('ranking-totals').replaceChildren(...rows.flatMap(([label, value]) => [el('span', '', label), el('strong', '', String(value))]));
  }

  /** `notice` aparece no lugar da lista (carregando, sem conexão) ou acima dela. */
  renderRanking(entries, notice = null) {
    const list = $('ranking-list');
    const rows = [];
    if (notice) {
      const item = document.createElement('li');
      item.className = 'notice';
      item.textContent = notice;
      rows.push(item);
    }
    if (entries.length === 0 && !notice) {
      const empty = document.createElement('li');
      empty.innerHTML = '<span></span><span>Nenhuma partida ainda. Que tal a primeira?</span><span></span>';
      rows.push(empty);
    }
    list.replaceChildren(
      ...rows,
      ...entries.map((entry, index) => {
        const hero = HEROES.find((h) => h.id === entry.heroId);
        const item = document.createElement('li');
        if (index < 3) item.classList.add(`podium-${index + 1}`);
        item.innerHTML = `
          <span class="pos">${index + 1}</span>
          <span><strong></strong><br /><span class="meta">${hero?.role ?? ''}${entry.threat ? ` · Ameaça ${entry.threat}` : ''} · ${formatTime(entry.time)} · ${entry.kills} abates · Nv ${entry.level}${entry.victory ? ' · vitória' : ''}</span></span>
          <span class="score">${entry.score}</span>`;
        // textContent evita que um nome digitado vire HTML.
        item.querySelector('strong').textContent = entry.name || 'Anônimo';
        return item;
      }),
    );
  }

  // ---------- Subida de nível ----------

  showLevelUp(choices, onPick, { rerolls = 0, onReroll = () => {} } = {}) {
    this.show('levelup');
    $('levelup-list').replaceChildren(
      ...choices.map((choice, index) => {
        const card = document.createElement('button');
        card.className = choice.kind === 'evolution' || choice.kind === 'chest' ? `card ${choice.kind}` : 'card';
        card.style.setProperty('--i', index); // atraso da animação de entrada
        const levelText =
          choice.kind === 'evolution'
            ? 'Lendária'
            : choice.kind === 'chest'
              ? 'Rara'
              : choice.level
                ? choice.isNew
                  ? 'Nova'
                  : `Nv ${choice.level}`
                : '';
        card.innerHTML = `
          <span class="level">${levelText}</span>
          <span class="tag">${KIND_LABEL[choice.kind]}</span>
          <h3>${choice.name}</h3>
          <p>${choice.description}</p>
          <p class="hint key-hint">Tecla ${index + 1}</p>`;
        if (choice.kind === 'weapon' || choice.kind === 'evolution') card.prepend(weaponIcon(choice.id));
        else if (choice.kind === 'passive') card.prepend(weaponIcon(choice.id, ABILITY_ART.iconPath));
        else if (choice.kind === 'reward') card.prepend(el('span', 'icon reward-icon', choice.id === 'onigiri' ? '🍙' : '💰'));
        else if (choice.kind === 'chest') card.prepend(el('span', 'icon reward-icon', choice.icon));
        card.addEventListener('click', () => {
          this.clearLevelUpKeys();
          onPick(choice);
        });
        return card;
      }),
    );
    // Troca de cartas do Mestre das Cartas (Dojo).
    const reroll = $('btn-reroll');
    reroll.classList.toggle('hidden', rerolls <= 0);
    reroll.textContent = `Trocar cartas (${rerolls}) · R`;
    reroll.onclick = () => {
      this.clearLevelUpKeys();
      onReroll();
    };
    // Atalho de teclado: 1, 2 ou 3 escolhem a carta; R troca as cartas.
    this.clearLevelUpKeys();
    this.levelUpKeys = (event) => {
      if (event.key.toLowerCase() === 'r' && rerolls > 0 && !event.repeat) {
        this.clearLevelUpKeys();
        onReroll();
        return;
      }
      const choice = choices[Number(event.key) - 1];
      if (!choice || event.repeat) return;
      this.clearLevelUpKeys();
      onPick(choice);
    };
    window.addEventListener('keydown', this.levelUpKeys);
  }

  clearLevelUpKeys() {
    if (this.levelUpKeys) window.removeEventListener('keydown', this.levelUpKeys);
    this.levelUpKeys = null;
  }

  // ---------- Pausa ----------

  showPause(game) {
    this.show('pause');
    // No desafio, a pausa lembra as regras da semana.
    const box = $('pause-challenge');
    box.classList.toggle('hidden', !game.challenge);
    if (game.challenge) {
      const list = el('ul');
      list.append(...game.challenge.rules.map((rule) => el('li', '', rule)));
      box.replaceChildren(el('strong', '', `${game.challenge.kanji} Desafio da semana: ${game.challenge.name}`), list);
    }
    const weapons = game.weapons.map(
      (w) =>
        `<span class="with-icon"><img class="icon-small" alt="" src="${WEAPON_ART.iconPath}/${w.id}.png" onerror="this.remove()">${WEAPONS[w.id].name}</span><strong>${WEAPONS[w.id].evolved ? 'Lendária' : `Nv ${w.level}`}</strong>`,
    );
    const passives = Object.entries(game.passives).map(
      ([id, level]) =>
        `<span class="with-icon"><img class="icon-small" alt="" src="${ABILITY_ART.iconPath}/${id}.png" onerror="this.remove()">${PASSIVES[id].name}</span><strong>Nv ${level}</strong>`,
    );
    $('pause-build').innerHTML = [...weapons, ...passives].join('');
  }

  // ---------- Fim de partida ----------

  showGameOver(result, score, position, playerName, showWorld = false) {
    this.show('gameover');
    $('gameover-title').textContent = result.victory ? (MAPS.find((m) => m.id === result.mapId) ?? MAPS[0]).victoryText : 'Fim de jogo';
    const rows = [
      ['Tempo', formatTime(result.time)],
      ['Abates', result.kills],
      ['Nível', result.level],
      ['Moedas ganhas', result.coinsEarned],
      ...(result.threat > 0 ? [['Ameaça', `${result.threat} · ${THREAT.names[result.threat]}`]] : []),
      ['Pontuação', score],
      ...(result.challenge
        ? [
            [
              `Desafio: ${result.challengeName}`,
              result.challengeBonus ? `vencido! +${result.challengeBonus} moedas` : `melhor ${formatTime(result.challengeBest)}`,
            ],
          ]
        : [['Ranking', position ? `${position}º lugar` : 'fora do top 10']]),
      ...(result.missionsDone ?? []).map((mission) => [`Missão: ${mission.text}`, `+${mission.reward} moedas`]),
      ...(result.achievementsDone ?? []).map((achievement) => [`Conquista: ${achievement.name}`, `+${achievement.reward} moedas`]),
    ];
    if (showWorld) rows.push(['Ranking mundial', '<span id="stat-world">enviando…</span>']);
    $('gameover-stats').innerHTML = rows.map(([label, value]) => `<span>${label}</span><strong>${value}</strong>`).join('');
    this.renderBuildStrip(result.weapons ?? [], result.passives ?? {});
    $('player-name').value = playerName;
  }

  /** Resumo da build no fim da partida: ícone de cada arma e passiva com o nível num selo. */
  renderBuildStrip(weapons, passives) {
    const chip = (src, name, badge, legendary = false) => {
      const item = el('span', legendary ? 'build-chip legendary' : 'build-chip');
      item.title = `${name} · ${badge}`;
      item.setAttribute('aria-label', `${name}, ${badge}`);
      const img = el('img');
      img.alt = '';
      img.src = src;
      img.addEventListener('error', () => img.replaceWith(el('span', 'build-chip-name', name.slice(0, 2))));
      item.append(img, el('small', '', badge));
      return item;
    };
    const items = [
      ...weapons.map(({ id, level }) => {
        const data = WEAPONS[id];
        return chip(`${WEAPON_ART.iconPath}/${id}.png`, data?.name ?? id, data?.evolved ? '★' : `${level}`, Boolean(data?.evolved));
      }),
      ...Object.entries(passives).map(([id, level]) => chip(`${ABILITY_ART.iconPath}/${id}.png`, PASSIVES[id]?.name ?? id, `${level}`)),
    ];
    $('gameover-build').replaceChildren(...items);
    $('gameover-build').classList.toggle('hidden', items.length === 0);
  }

  /** Mostra a posição no ranking mundial quando a resposta chega. */
  setWorldRank(text) {
    const target = document.getElementById('stat-world');
    if (target) target.textContent = text;
  }

  // ---------- HUD ----------

  updateHud(game) {
    const { player } = game;
    this.set('hud-time', formatTime(game.time));
    this.set('hud-kills', `${game.kills} abates`);
    this.set('hud-coins', `${game.coins} moedas`);
    this.set('hud-level', `Nv ${game.level}`);
    this.set('hud-hp', `${Math.ceil(Math.max(0, player.hp))} / ${Math.round(player.stats.maxHp)}`);
    this.setWidth('xp-fill', game.xp / game.xpNext);
    this.setWidth('hp-fill', player.hp / player.stats.maxHp);

    const charge = game.ultimateCharge / RUN.ultimateCharge;
    const fill = `${Math.round(charge * 100)}%`;
    if (this.hudCache.ult !== fill) {
      $('ult-fill').style.height = fill;
      this.hudCache.ult = fill;
    }
    const ready = game.ultimateReady;
    if (this.hudCache.ready !== ready) {
      $('btn-ult').classList.toggle('ready', ready);
      $('btn-ult').disabled = !ready;
      this.hudCache.ready = ready;
    }
  }

  /** Só mexe no DOM quando o texto muda, para não pesar a cada quadro. */
  set(id, text) {
    if (this.hudCache[id] === text) return;
    $(id).textContent = text;
    this.hudCache[id] = text;
  }

  setWidth(id, ratio) {
    const value = `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`;
    if (this.hudCache[id] === value) return;
    $(id).style.width = value;
    this.hudCache[id] = value;
  }
}
