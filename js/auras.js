// Cores de aura: o anel e o brilho embaixo do herói na partida. Cada faixa do Dojo abre uma cor nova,
// e a cor da própria faixa preta é o carmim (preto sumiria no chão escuro dos mapas).
// Só muda a aparência. Sem DOM, para poder testar.

import { DOJO_BELTS, META_UPGRADES } from './config.js';

/** Aura "padrão" usa a cor do herói; as outras abrem com as faixas, na mesma ordem. */
export const AURAS = [
  { id: 'padrao', name: 'Cor do herói', color: null, belt: 0 },
  { id: 'branca', name: 'Branca', color: '#f4f0ea', belt: 0 },
  { id: 'amarela', name: 'Amarela', color: '#ffd23f', belt: 1 },
  { id: 'laranja', name: 'Laranja', color: '#ff9f1c', belt: 2 },
  { id: 'verde', name: 'Verde', color: '#5fd16a', belt: 3 },
  { id: 'azul', name: 'Azul', color: '#4f9bff', belt: 4 },
  { id: 'marrom', name: 'Marrom', color: '#c08a5a', belt: 5 },
  { id: 'roxa', name: 'Roxa', color: '#b866ff', belt: 6 },
  { id: 'carmim', name: 'Carmim', color: '#ff2e63', belt: 7 },
];

/** Fração dos níveis do Dojo já comprados (0 a 1), a mesma que decide a faixa. */
export function dojoFraction(save) {
  const owned = META_UPGRADES.reduce((sum, u) => sum + Math.min(u.maxLevel, save.upgrades?.[u.id] ?? 0), 0);
  const total = META_UPGRADES.reduce((sum, u) => sum + u.maxLevel, 0);
  return total ? owned / total : 0;
}

/** Índice da faixa atual em DOJO_BELTS. */
export function beltIndex(save) {
  const fraction = dojoFraction(save);
  let index = 0;
  DOJO_BELTS.forEach((belt, i) => {
    if (fraction >= belt.from) index = i;
  });
  return index;
}

export const isAuraUnlocked = (save, aura) => aura.belt <= beltIndex(save);

/** Aura escolhida, se ainda estiver aberta; senão a padrão. */
export function selectedAura(save) {
  const aura = AURAS.find((a) => a.id === save.aura);
  return aura && isAuraUnlocked(save, aura) ? aura : AURAS[0];
}

/** Cor da aura na partida: a escolhida ou a cor do herói. */
export const auraColor = (save, hero) => selectedAura(save).color ?? hero.color;

/** Escolhe uma aura. Só aceita as que já abriram. */
export function chooseAura(save, id) {
  const aura = AURAS.find((a) => a.id === id);
  if (!aura || !isAuraUnlocked(save, aura)) return false;
  save.aura = aura.id;
  return true;
}
