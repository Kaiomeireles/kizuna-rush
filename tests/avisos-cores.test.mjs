// Avisos de golpe seguem a paleta de cores (padrão ou daltonismo). Rode com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { setColorMode, COLOR_MODES } = await import('../js/cores.js');
const { warningColor } = await import('../js/renderer.js');

test('linha de aviso usa a cor de perigo da paleta', () => {
  setColorMode('padrao');
  assert.equal(warningColor(0.5), `rgba(${COLOR_MODES.padrao.hazard.join(', ')}, 0.5)`);
  setColorMode('daltonismo');
  assert.equal(warningColor(0.5), `rgba(${COLOR_MODES.daltonismo.hazard.join(', ')}, 0.5)`);
  setColorMode('padrao');
});

test('o renderer não tem mais vermelho fixo em avisos, vida baixa e golpe', () => {
  const code = readFileSync(new URL('../js/renderer.js', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /rgba\(255, 80, 80/);
  assert.doesNotMatch(code, /rgba\(255, 0, 40/);
  assert.doesNotMatch(code, /rgba\(255, 40, 60/);
});
