// Cores que carregam informação na partida (dano, cura, vida e perigo), com uma versão para daltonismo.
// A versão para daltonismo usa a paleta Okabe-Ito: azul no lugar do verde e laranja no lugar do vermelho,
// para que vida cheia, dano e área de perigo nunca dependam de separar vermelho de verde.

export const COLOR_MODES = {
  padrao: {
    label: 'padrão',
    damage: '#ff5b4a',
    heal: '#3ecf6e',
    hpHigh: '#5be37d',
    hpMid: '#ffd23f',
    hpLow: '#ff5b4a',
    hazard: [255, 60, 70], // rgb do aviso de explosão no chão
  },
  daltonismo: {
    label: 'daltonismo',
    damage: '#ff8a1f',
    heal: '#56b4e9',
    hpHigh: '#56b4e9',
    hpMid: '#f0e442',
    hpLow: '#ff8a1f',
    hazard: [255, 150, 20],
  },
};

/** Cores em uso agora. Game e Renderer leem daqui; `setColorMode` troca tudo de uma vez. */
export const colors = { mode: 'padrao', ...COLOR_MODES.padrao };

export function setColorMode(mode) {
  const palette = COLOR_MODES[mode] ?? COLOR_MODES.padrao;
  Object.assign(colors, palette, { mode: COLOR_MODES[mode] ? mode : 'padrao' });
  return colors.mode;
}

/** Próximo modo da lista (o botão do menu alterna entre eles). */
export function nextColorMode(mode) {
  const ids = Object.keys(COLOR_MODES);
  return ids[(ids.indexOf(mode) + 1) % ids.length];
}
