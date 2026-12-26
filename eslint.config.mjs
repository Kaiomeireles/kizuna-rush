// ESLint do Kizuna Rush: pega variável que ninguém usa e nome que não existe (erro de digitação).
// Roda no GitHub Actions a cada push (veja .github/workflows/testes.yml) e localmente com `npm run lint`.
// Sem plugins nem import: o arquivo funciona com o ESLint que o `npx` baixar.

const browser = [
  'window', 'document', 'localStorage', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance',
  'HTMLInputElement', 'console', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout',
  'AbortController', 'fetch', 'AudioContext', 'navigator', 'URL', 'Image', 'getComputedStyle', 'matchMedia', 'CSS',
];

export default [
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: Object.fromEntries(browser.map((name) => [name, 'readonly'])),
    },
    rules: { 'no-unused-vars': 'error', 'no-undef': 'error' },
  },
];
