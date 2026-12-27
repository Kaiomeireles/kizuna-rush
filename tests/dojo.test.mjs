// O Dojo grande: dados coerentes (ids, pré-requisitos, ícones) e o efeito de cada melhoria dentro do jogo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { HEROES, META_BRANCHES, META_UPGRADES, RUN, metaLockedReason, metaTotalLevels, metaUpgradeCost } = await import('../js/config.js');
const { Game } = await import('../js/game.js');

const maxed = () => Object.fromEntries(META_UPGRADES.map((u) => [u.id, u.maxLevel]));
const newGame = (upgrades = {}, hero = HEROES[0], events = {}) => {
  const game = new Game(hero, { upgrades }, { onLevelUp() {}, onGameOver() {}, ...events });
  game.spawnTimer = 999;
  return game;
};

test('ids são únicos, caminhos existem e os pré-requisitos apontam para melhorias reais e anteriores', () => {
  const ids = META_UPGRADES.map((u) => u.id);
  assert.equal(new Set(ids).size, ids.length);
  const branches = new Set(META_BRANCHES.map((b) => b.id));
  META_UPGRADES.forEach((upgrade, index) => {
    assert.ok(branches.has(upgrade.branch), `${upgrade.id}: caminho ${upgrade.branch}`);
    assert.ok(upgrade.maxLevel >= 1 && upgrade.baseCost > 0);
    for (const need of upgrade.requires ?? []) {
      if (need.total !== undefined) continue;
      const at = ids.indexOf(need.id);
      assert.ok(at >= 0 && at < index, `${upgrade.id} exige ${need.id}, que precisa vir antes`);
      assert.ok(need.level <= META_UPGRADES[at].maxLevel, `${upgrade.id}: nível ${need.level} de ${need.id} não existe`);
    }
  });
});

test('toda melhoria tem ícone (ou retrato do herói, na maestria)', () => {
  for (const upgrade of META_UPGRADES) {
    if (upgrade.hero) {
      assert.ok(
        HEROES.some((h) => h.id === upgrade.hero),
        `herói de ${upgrade.id}`,
      );
      assert.ok(existsSync(new URL(`../assets/sprites/heroes/${upgrade.hero}/idle.png`, import.meta.url)));
    } else {
      assert.ok(existsSync(new URL(`../assets/sprites/dojo/${upgrade.id}.png`, import.meta.url)), `ícone de ${upgrade.id}`);
    }
  }
});

test('o que falta para liberar é dito em texto, e some quando o requisito é cumprido', () => {
  const armor = META_UPGRADES.find((u) => u.id === 'armadura');
  assert.match(metaLockedReason(armor, {}), /Treino de Resistência nível 3/);
  assert.equal(metaLockedReason(armor, { vida: 3 }), null);
  const belt = META_UPGRADES.find((u) => u.id === 'faixa');
  assert.match(metaLockedReason(belt, { vida: 5 }), /45 níveis/);
  assert.equal(metaLockedReason(belt, maxed()), null);
  assert.equal(metaTotalLevels({ vida: 2, poder: 1, 'mestre-akari': 5 }), 3, 'a maestria não conta no total');
  assert.ok(metaUpgradeCost(armor, 4) > metaUpgradeCost(armor, 0));
});

test('sem Dojo o herói é o herói base; com o Dojo todo os atributos sobem', () => {
  const base = newGame().player.stats;
  assert.equal(base.maxHp, HEROES[0].stats.maxHp);
  assert.equal(base.armor, 0);
  assert.equal(base.critChance, RUN.critChance);
  const full = newGame(maxed()).player.stats;
  assert.ok(full.maxHp > base.maxHp + 50);
  assert.ok(full.damage > base.damage * 1.25);
  assert.ok(full.cooldown < base.cooldown && full.area > base.area && full.speed > base.speed);
  assert.ok(full.armor > 0 && full.armor <= 0.05 + 1e-9, 'a armadura é modesta');
  assert.ok(full.iframes > base.iframes && full.critChance > base.critChance);
  assert.ok(full.xpMultiplier > 1 && full.ultimateGain > 1 && full.healLuck > 1 && full.coinMultiplier > 1);
});

test('a maestria vale só para o herói dela', () => {
  const akari = HEROES.find((h) => h.id === 'akari');
  const yumi = HEROES.find((h) => h.id === 'yumi');
  const own = newGame({ 'mestre-akari': 5 }, akari).player.stats;
  const other = newGame({ 'mestre-akari': 5 }, yumi).player.stats;
  assert.equal(own.maxHp, akari.stats.maxHp + 20);
  assert.equal(other.maxHp, yumi.stats.maxHp);
});

test('a armadura reduz o dano recebido', () => {
  const plain = newGame();
  const armored = newGame({ armadura: 5 });
  plain.damagePlayer(20);
  armored.damagePlayer(20);
  assert.equal(plain.player.hp, plain.player.stats.maxHp - 20);
  assert.ok(Math.abs(armored.player.hp - (armored.player.stats.maxHp - 19)) < 1e-9, '5 níveis = -5%');
});

test('o Cofre do Dojo dá moedas iniciais e o Eco do Kizuna enche o especial mais rápido', () => {
  assert.equal(newGame({ cofre: 3 }).coins, 30);
  const plain = newGame();
  const echo = newGame({ kizuna: 5 });
  for (const game of [plain, echo]) {
    game.enemies.push({
      type: 'hitodama',
      x: 500,
      y: 500,
      radius: 8,
      hp: 1,
      def: { xp: 1, coinChance: 0, coins: 0 },
      knockX: 0,
      knockY: 0,
    });
    game.killEnemy(game.enemies[0]);
  }
  assert.equal(plain.ultimateCharge, 1);
  assert.ok(echo.ultimateCharge > 1.2);
});

test('a Sabedoria dos Anciãos dá mais experiência', () => {
  const plain = newGame();
  const wise = newGame({ sabedoria: 5 });
  plain.gainXp(1);
  wise.gainXp(1);
  assert.ok(wise.xp > plain.xp);
});

test('o Segundo Fôlego devolve o herói uma vez por nível e depois deixa cair', () => {
  let result = null;
  const game = newGame({ fenix: 1 }, HEROES[0], { onGameOver: (r) => (result = r) });
  game.player.hp = 0;
  game.update(1 / 60, { direction: { x: 0, y: 0 } });
  assert.equal(result, null, 'voltou');
  assert.ok(Math.abs(game.player.hp - game.player.stats.maxHp * 0.4) < 1);
  assert.ok(game.player.invulnerable > 1);
  assert.equal(game.revives, 0);
  game.player.hp = 0;
  game.update(1 / 60, { direction: { x: 0, y: 0 } });
  assert.ok(result, 'na segunda queda o jogo acaba');
});

test('o Mestre das Cartas troca as cartas sem gastar o nível, e só enquanto houver trocas', () => {
  const shown = [];
  const game = newGame({ cartas: 2 }, HEROES[0], { onLevelUp: (choices) => shown.push(choices) });
  game.pendingLevelUps = 1;
  game.openLevelUp();
  assert.equal(shown.length, 1);
  game.rerollChoices();
  game.rerollChoices();
  game.rerollChoices(); // sem trocas sobrando
  assert.equal(shown.length, 3);
  assert.equal(game.rerolls, 0);
  assert.equal(game.pendingLevelUps, 1, 'o nível continua pendente');
});

test('o Trevo de Inari aumenta a chance de onigiri', () => {
  // Sorteio fixo em 0,05: o oni comum (4%) não solta onigiri, com o Trevo no 5 (6%) solta sempre.
  // Assim o teste não depende da sorte (antes falhava de vez em quando).
  const random = Math.random;
  Math.random = () => 0.05;
  const count = (upgrades) => {
    const game = newGame(upgrades);
    game.player.hp = 1;
    let drops = 0;
    for (let i = 0; i < 4000; i++) {
      game.pickups.length = 0;
      game.enemies.push({ type: 'oni', x: 500, y: 500, radius: 12, hp: 1, def: { xp: 1, coinChance: 0, coins: 0 }, knockX: 0, knockY: 0 });
      game.killEnemy(game.enemies.at(-1));
      game.enemies.length = 0;
      if (game.pickups.some((p) => p.kind === 'heal')) drops++;
    }
    return drops;
  };
  try {
    assert.equal(newGame({ trevo: 5 }).player.stats.healLuck, 1.5);
    assert.equal(count({}), 0);
    assert.equal(count({ trevo: 5 }), 4000);
  } finally {
    Math.random = random;
  }
});

test('a Ameaça deixa os yokais mais fortes e dá mais moedas, e o nível 0 não muda nada', async () => {
  const { THREAT } = await import('../js/config.js');
  const spawn = (threat) => {
    const game = new Game(HEROES[0], { upgrades: {}, threat }, { onLevelUp() {}, onGameOver() {} });
    game.spawnTimer = 999;
    game.spawnEnemy('oni', { x: 300, y: 300 });
    return game;
  };
  const calm = spawn(0);
  const fierce = spawn(5);
  assert.equal(fierce.threat, 5);
  assert.ok(Math.abs(fierce.enemies[0].hp / calm.enemies[0].hp - (1 + THREAT.hp * 5)) < 1e-9);
  assert.ok(fierce.player.stats.coinMultiplier > calm.player.stats.coinMultiplier);
  assert.equal(
    new Game(HEROES[0], { upgrades: {}, threat: 99 }, { onLevelUp() {}, onGameOver() {} }).threat,
    THREAT.max,
    'o nível é limitado',
  );
  assert.equal(new Game(HEROES[0], { upgrades: {} }, { onLevelUp() {}, onGameOver() {} }).threat, 0, 'save antigo sem Ameaça');
});

test('vencer abre o próximo nível de Ameaça e o resultado informa o nível jogado', () => {
  let result = null;
  const game = new Game(HEROES[0], { upgrades: {}, threat: 2 }, { onLevelUp() {}, onGameOver: (r) => (result = r) });
  game.finish(true);
  assert.equal(result.threat, 2);
});

test('a faixa do Dojo sobe com o progresso, do branco ao preto', async () => {
  const { dojoBelt, DOJO_BELTS } = await import('../js/config.js');
  assert.equal(dojoBelt(0).name, 'Faixa Branca');
  assert.equal(dojoBelt(0.5).name, 'Faixa Verde');
  assert.equal(dojoBelt(0.6).name, 'Faixa Azul');
  assert.equal(dojoBelt(1).name, 'Faixa Preta');
  assert.deepEqual(
    DOJO_BELTS.map((b) => b.from),
    [...DOJO_BELTS.map((b) => b.from)].sort((a, b) => a - b),
  );
});

test('o custo dos níveis cresce 60% por nível e não tem preço torto', () => {
  const upgrade = { baseCost: 100 };
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((l) => metaUpgradeCost(upgrade, l)),
    [100, 160, 260, 410, 660],
  );
});
