// Service worker do Kizuna Rush: deixa o jogo abrir e rodar sem internet depois da primeira visita.
//
// - Código (HTML, JS, CSS, manifesto): rede primeiro, para cada atualização chegar na hora.
//   Sem rede, usa a última cópia guardada.
// - Arte e som (assets/): usa a cópia guardada na hora e atualiza em segundo plano.
// - O ranking mundial (outro domínio) passa direto: sem internet ele já cai para o ranking do aparelho.
//
// Arquivo novo em js/? Coloque em SHELL (o teste tests/offline.test.mjs avisa se esquecer).

const VERSION = 'v8';
const CACHE = `kizuna-rush-${VERSION}`;

const SHELL = [
  './',
  'index.html',
  'css/style.css',
  'manifest.webmanifest',
  'favicon.svg',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/icone-192.png',
  'assets/icons/icone-512.png',
  'assets/icons/icone-maskable-512.png',
  'js/audio.js',
  'js/config.js',
  'js/conquistas.js',
  'js/cores.js',
  'js/desafio.js',
  'js/auras.js',
  'js/qualidade.js',
  'js/data/asakusa.js',
  'js/data/dotonbori.js',
  'js/data/kyoto.js',
  'js/data/patio.js',
  'js/game.js',
  'js/haptics.js',
  'js/input.js',
  'js/leaderboard.js',
  'js/lore.js',
  'js/main.js',
  'js/menu-stage.js',
  'js/missoes.js',
  'js/nomes.js',
  'js/novidades.js',
  'js/online-config.js',
  'js/online.js',
  'js/preload.js',
  'js/renderer.js',
  'js/skins.js',
  'js/spatial-hash.js',
  'js/sprites.js',
  'js/stats.js',
  'js/storage.js',
  'js/ui.js',
  'js/utils.js',
  'js/weapons.js',
];

const CODE = /\.(?:html|js|mjs|css|webmanifest)$/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('kizuna-rush-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isCode = request.mode === 'navigate' || CODE.test(url.pathname) || url.pathname.endsWith('/');
  event.respondWith(isCode ? networkFirst(request) : cacheFirst(request));
});

/**
 * Rede primeiro; sem rede, a última cópia (a página inicial serve para qualquer navegação).
 * `no-cache` pergunta ao servidor se o arquivo mudou mesmo que o navegador tenha uma cópia recente:
 * o GitHub Pages deixa o código 10 minutos no cache, e um main.js novo com um renderer.js velho quebrava.
 */
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // Uma navegação não aceita opções novas; refazer pela URL mantém o pedido igual.
    const response = await fetch(request.mode === 'navigate' ? request.url : request, { cache: 'no-cache' });
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ?? (request.mode === 'navigate' ? await cache.match('index.html') : undefined);
    if (cached) return cached;
    throw error;
  }
}

/** Cópia guardada na hora (e atualiza em segundo plano); sem cópia, busca na rede e guarda. */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  if (cached) return cached;
  return (await fresh) ?? Response.error();
}
