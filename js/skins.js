// Regras das skins: o que o jogador tem, o que está vestindo e como compra. Sem DOM, para poder testar.

import { SKINS, SKIN_RARITIES, SPRITES, skinById } from './config.js';

/** Skins de um herói, da mais barata à mais rara. */
export const skinsOfHero = (heroId) => SKINS.filter((skin) => skin.hero === heroId);

export const skinPrice = (skin) => SKIN_RARITIES[skin.rarity].price;

export const ownsSkin = (save, skinId) => Boolean(save.ownedSkins?.[skinId]);

/** Skin vestida pelo herói, ou null (uniforme original). Só vale se o jogador tem a skin e ela é desse herói. */
export function equippedSkin(save, heroId) {
  const skin = skinById(save.skins?.[heroId]);
  return skin && skin.hero === heroId && ownsSkin(save, skin.id) ? skin : null;
}

/** Id usado para achar a arte do herói: a pasta da skin vestida, ou o próprio herói. */
export function heroSpriteId(save, heroId) {
  const skin = equippedSkin(save, heroId);
  return skin ? `${heroId}/skins/${skin.id}` : heroId;
}

/** Compra uma skin. Devolve { ok, reason } e só mexe no save quando dá certo. */
export function buySkin(save, skinId) {
  const skin = skinById(skinId);
  if (!skin) return { ok: false, reason: 'unknown' };
  if (ownsSkin(save, skin.id)) return { ok: false, reason: 'owned' };
  const price = skinPrice(skin);
  if (save.coins < price) return { ok: false, reason: 'coins' };
  save.coins -= price;
  (save.ownedSkins ??= {})[skin.id] = true;
  return { ok: true, price };
}

/** Veste uma skin (ou volta ao uniforme original com null). Só aceita skins que o jogador tem. */
export function equipSkin(save, heroId, skinId) {
  save.skins ??= {};
  if (skinId === null) {
    delete save.skins[heroId];
    return true;
  }
  const skin = skinById(skinId);
  if (!skin || skin.hero !== heroId || !ownsSkin(save, skin.id)) return false;
  save.skins[heroId] = skin.id;
  return true;
}

/** Quantas skins o jogador já tem, e o total. */
export const skinCount = (save) => ({ owned: SKINS.filter((skin) => ownsSkin(save, skin.id)).length, total: SKINS.length });

export const skinSheetPath = (skin, file) => `${SPRITES.path}/${skin.hero}/skins/${skin.id}/${file}`;
