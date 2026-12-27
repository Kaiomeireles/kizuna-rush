// Todo arquivo do jogo precisa ser JavaScript válido. O main.js e o renderer não são importados pelos outros
// testes (mexem no navegador), então um erro de sintaxe neles passaria batido e deixaria o jogo morto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : [],
  );

test('todos os arquivos de js/ têm sintaxe válida', () => {
  for (const file of files('js')) {
    assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', join(root, file)], { stdio: 'pipe' }), file);
  }
});

test('o main.js declara o laço do jogo uma vez só e o agenda antes de atualizar', () => {
  const main = readFileSync(join(root, 'js/main.js'), 'utf8');
  assert.equal(main.match(/function frame\(/g).length, 1);
  assert.ok(main.indexOf('requestAnimationFrame(frame);') < main.indexOf('countFps(realDt)'), 'agenda o próximo quadro primeiro');
});
