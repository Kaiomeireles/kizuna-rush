// Pré-carrega as imagens dos menus e das cartas assim que o jogo abre. Sem isto, cada tela baixava
// o ícone só na hora de aparecer, e a carta ficava vazia até o arquivo chegar (pior em conexão lenta).

import {
  ABILITY_ART,
  CHEST,
  ENEMIES,
  EVOLUTIONS,
  HEROES,
  MAPS,
  META_UPGRADES,
  PASSIVES,
  SPRITES,
  WEAPONS,
  WEAPON_ART,
  YOKAI_SPRITES,
} from './config.js';

/** Endereço de toda imagem que um menu ou carta pode mostrar. */
export function artUrls() {
  const urls = new Set();
  for (const id of Object.keys(WEAPONS)) urls.add(`${WEAPON_ART.iconPath}/${id}.png`);
  for (const evolution of EVOLUTIONS) urls.add(`${WEAPON_ART.iconPath}/${evolution.into}.png`);
  for (const id of Object.keys(PASSIVES)) urls.add(`${ABILITY_ART.iconPath}/${id}.png`);
  for (const upgrade of META_UPGRADES) {
    if (!upgrade.hero) urls.add(`assets/sprites/dojo/${upgrade.id}.png`);
  }
  for (const hero of HEROES) {
    urls.add(`${SPRITES.path}/${hero.id}/menu.webp`);
    urls.add(`${SPRITES.path}/${hero.id}/idle.png`);
  }
  for (const id of Object.keys(YOKAI_SPRITES.scale)) {
    if (ENEMIES[id] && !YOKAI_SPRITES.pending?.includes(id)) urls.add(`${YOKAI_SPRITES.path}/${id}/move.png`);
  }
  urls.add(CHEST.art);
  urls.add('assets/sprites/itens/bau-aberto.png');
  for (const map of MAPS) {
    urls.add(`assets/maps/mini/${map.id}.jpg`);
    urls.add(`assets/maps/fundo/${map.id}.jpg`);
  }
  return [...urls];
}

const held = []; // guarda as imagens para o navegador não descartá-las da memória

export function preloadArt(ImageClass = globalThis.Image) {
  for (const url of artUrls()) {
    const image = new ImageClass();
    image.decoding = 'async';
    image.src = url;
    held.push(image);
  }
  return held.length;
}
