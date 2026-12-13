// Menus, HUD e telas em HTML. O canvas cuida só do jogo em si.

import { ABILITY_ART, ENEMIES, EVOLUTIONS, HEROES, MAPS, META_UPGRADES, PASSIVES, RUN, WEAPONS, WEAPON_ART, isMapUnlocked, metaUpgradeCost } from './config.js';
import { LORE_ENEMIES, LORE_HEROES, LORE_MAPS, LORE_PASSIVES, LORE_WEAPONS, LORE_WORLD } from './lore.js';
import { upgradeLevel } from './storage.js';
import { formatTime } from './utils.js';

const $ = (id) => document.getElementById(id);

const SCREENS = ['menu', 'dojo', 'codex', 'ranking', 'levelup', 'pause', 'gameover'];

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

const KIND_LABEL = { weapon: 'Arma', passive: 'Passiva', reward: 'Recompensa', evolution: 'Evolução' };

export class UI {
  constructor() {
    this.hudCache = {};
  }

  // ---------- Navegação ----------

  show(name) {
    for (const screen of SCREENS) $(`screen-${screen}`).classList.toggle('hidden', screen !== name);
  }

  hideScreens() {
    for (const screen of SCREENS) $(`screen-${screen}`).classList.add('hidden');
  }

  setHudVisible(visible) {
    $('hud').classList.toggle('hidden', !visible);
    this.hudCache = {};
  }

  // ---------- Menu principal ----------

  renderMenu(save, onSelectHero, onSelectMap) {
    $('menu-coins').textContent = save.coins;
    const list = $('hero-list');
    list.replaceChildren(
      ...HEROES.map((hero) => {
        const card = document.createElement('button');
        card.className = 'hero-card';
        card.classList.toggle('selected', hero.id === save.selectedHero);
        card.style.setProperty('--hero-color', hero.color);
        card.innerHTML = `
          <div class="hero-avatar">${hero.glyph}</div>
          <span class="role">${hero.role}</span>
          <h3>${hero.name}</h3>
          <p>${hero.description}</p>
          <p>Especial: <strong>${hero.ultimate.name}</strong></p>`;
        card.addEventListener('click', () => onSelectHero(hero.id));
        return card;
      }),
    );
    this.renderMaps(save, onSelectMap);
  }

  /** Cartas dos mapas: o mapa trancado mostra o que falta para liberar. */
  renderMaps(save, onSelectMap) {
    $('map-list').replaceChildren(
      ...MAPS.map((map) => {
        const unlocked = isMapUnlocked(map, save.wins);
        const best = save.bestTimeByMap?.[map.id];
        const card = document.createElement('button');
        card.className = 'map-card';
        card.classList.toggle('selected', unlocked && map.id === save.selectedMap);
        card.style.setProperty('--map-color', map.palette.accent);
        card.disabled = !unlocked;
        const lockedBy = map.unlock ? MAPS.find((m) => m.id === map.unlock.map)?.name : '';
        card.innerHTML = `
          <span class="city"></span>
          <h3></h3>
          <p class="desc"></p>
          <p class="state"></p>`;
        // textContent: os textos vêm dos dados, mas assim nada vira HTML por acidente.
        card.querySelector('.city').textContent = map.city;
        card.querySelector('h3').textContent = map.name;
        card.querySelector('.desc').textContent = map.description;
        card.querySelector('.state').textContent = unlocked
          ? best
            ? `Melhor tempo: ${formatTime(best)}`
            : 'Ainda sem recorde'
          : `Vença em ${lockedBy} para liberar`;
        card.addEventListener('click', () => onSelectMap(map.id));
        return card;
      }),
    );
  }

  // ---------- Dojo ----------

  renderDojo(save, onBuy) {
    $('dojo-coins').textContent = save.coins;
    $('dojo-list').replaceChildren(
      ...META_UPGRADES.map((upgrade) => {
        const level = upgradeLevel(save, upgrade.id);
        const maxed = level >= upgrade.maxLevel;
        const cost = metaUpgradeCost(upgrade, level);
        const card = document.createElement('div');
        card.className = 'card dojo';
        card.innerHTML = `
          <span class="level">${level}/${upgrade.maxLevel}</span>
          <h3>${upgrade.name}</h3>
          <p>${upgrade.description}</p>`;
        const button = document.createElement('button');
        button.className = 'btn';
        button.textContent = maxed ? 'Completo' : `Treinar (${cost} moedas)`;
        button.disabled = maxed || save.coins < cost;
        button.addEventListener('click', () => onBuy(upgrade, cost));
        card.append(button);
        return card;
      }),
    );
  }

  // ---------- Enciclopédia ----------

  /** Enciclopédia em abas. Evoluções ficam escondidas (???) até serem descobertas numa partida. */
  renderCodex(save, tab = 'evolucoes') {
    for (const button of $('codex-tabs').children) button.setAttribute('aria-selected', String(button.dataset.tab === tab));
    const taglines = {
      evolucoes: 'Leve uma arma ao nível máximo e escolha a passiva certa. A carta dourada aparece ao subir de nível.',
      armas: 'Todas as armas vêm do Kura, o arsenal da Academia Kizuna.',
      yokais: 'Regra dois da Academia: todo yokai foi alguma coisa antes.',
      mapas: 'Lugares onde o véu entre os mundos está fino.',
      mundo: 'Como tudo começou.',
    };
    $('codex-tagline').textContent = taglines[tab];

    const entry = (tag, title, recipe, text, found = true, icon = null, folder = WEAPON_ART.iconPath) => {
      const card = document.createElement('div');
      card.className = `card codex${found ? ' found' : ''}`;
      card.innerHTML = '<span class="tag"></span><h3></h3><p class="recipe"></p><p class="desc"></p>';
      card.querySelector('.tag').textContent = tag;
      card.querySelector('h3').textContent = title;
      card.querySelector('.recipe').textContent = recipe;
      card.querySelector('.desc').textContent = text;
      if (icon && found) card.prepend(weaponIcon(icon, folder));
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
          found ? LORE_WEAPONS[evolution.into] ?? result.description : 'Ainda não descoberta.',
          found,
          evolution.into,
        );
      });
    } else if (tab === 'armas') {
      cards = Object.entries(WEAPONS)
        .filter(([, weapon]) => !weapon.evolved)
        .map(([id, weapon]) => entry('Arma', weapon.name, weapon.description, LORE_WEAPONS[id] ?? '', true, id));
      cards.push(
        ...Object.entries(PASSIVES).map(([id, passive]) => entry('Virtude', passive.name, passive.description, LORE_PASSIVES[id] ?? '', true, id, ABILITY_ART.iconPath)),
      );
    } else if (tab === 'yokais') {
      cards = Object.entries(ENEMIES).map(([id, enemy]) => entry(`Yokai ${enemy.glyph}`, enemy.name, '', LORE_ENEMIES[id] ?? ''));
    } else if (tab === 'mapas') {
      cards = MAPS.map((map) => entry(map.city, map.name, map.description, LORE_MAPS[map.id] ?? ''));
    } else {
      cards = [entry('Mundo', 'Fenda sobre o rio Sumida', '', LORE_WORLD)];
      cards.push(...HEROES.map((hero) => entry(`${hero.role} ${hero.glyph}`, hero.name, hero.description, LORE_HEROES[hero.id] ?? '')));
    }
    $('codex-list').replaceChildren(...cards);
  }

  // ---------- Ranking ----------

  /** Marca a aba escolhida e esconde as abas do mundo quando o ranking online está desligado. */
  setRankingTabs(scope, onlineEnabled) {
    for (const tab of $('ranking-tabs').children) {
      const isWorld = tab.dataset.scope !== 'local';
      tab.classList.toggle('hidden', isWorld && !onlineEnabled);
      tab.setAttribute('aria-selected', String(tab.dataset.scope === scope));
    }
    $('ranking-tabs').classList.toggle('hidden', !onlineEnabled);
    $('ranking-tagline').textContent = onlineEnabled
      ? 'Seus melhores resultados e o ranking do mundo todo.'
      : 'Seus melhores resultados neste aparelho. O ranking do mundo todo vem em breve.';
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
        item.innerHTML = `
          <span class="pos">${index + 1}</span>
          <span><strong></strong><br /><span class="meta">${hero?.role ?? ''} · ${formatTime(entry.time)} · ${entry.kills} abates · Nv ${entry.level}${entry.victory ? ' · vitória' : ''}</span></span>
          <span class="score">${entry.score}</span>`;
        // textContent evita que um nome digitado vire HTML.
        item.querySelector('strong').textContent = entry.name || 'Anônimo';
        return item;
      }),
    );
  }

  // ---------- Subida de nível ----------

  showLevelUp(choices, onPick) {
    this.show('levelup');
    $('levelup-list').replaceChildren(
      ...choices.map((choice, index) => {
        const card = document.createElement('button');
        card.className = choice.kind === 'evolution' ? 'card evolution' : 'card';
        card.style.setProperty('--i', index); // atraso da animação de entrada
        const levelText = choice.kind === 'evolution' ? 'Lendária' : choice.level ? (choice.isNew ? 'Nova' : `Nv ${choice.level}`) : '';
        card.innerHTML = `
          <span class="level">${levelText}</span>
          <span class="tag">${KIND_LABEL[choice.kind]}</span>
          <h3>${choice.name}</h3>
          <p>${choice.description}</p>
          <p class="hint key-hint">Tecla ${index + 1}</p>`;
        if (choice.kind === 'weapon' || choice.kind === 'evolution') card.prepend(weaponIcon(choice.id));
        else if (choice.kind === 'passive') card.prepend(weaponIcon(choice.id, ABILITY_ART.iconPath));
        card.addEventListener('click', () => {
          this.clearLevelUpKeys();
          onPick(choice);
        });
        return card;
      }),
    );
    // Atalho de teclado: 1, 2 ou 3.
    this.clearLevelUpKeys();
    this.levelUpKeys = (event) => {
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
      ['Pontuação', score],
      ['Ranking', position ? `${position}º lugar` : 'fora do top 10'],
    ];
    if (showWorld) rows.push(['Ranking mundial', '<span id="stat-world">enviando…</span>']);
    $('gameover-stats').innerHTML = rows.map(([label, value]) => `<span>${label}</span><strong>${value}</strong>`).join('');
    $('player-name').value = playerName;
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
