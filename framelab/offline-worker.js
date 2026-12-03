const query = new URL(self.location.href).searchParams;
const scope = self.registration.scope;
const prefix = `framelab:${scope}:`;
const name = prefix + query.get('v');
const pages = ['index.html', 'patcher-lite.html'];
const coreFiles = [
  'ffmpeg/manifest.json', 'ffmpeg/ffmpeg-core.js', 'ffmpeg/ffmpeg-core.wasm',
  'ffmpeg/mt/ffmpeg-core.js', 'ffmpeg/mt/ffmpeg-core.wasm', 'ffmpeg/mt/ffmpeg-core.worker.js',
  'wasm-benchmark.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const manifest = await fetch(new URL('offline-manifest.json', scope), { cache: 'reload' });
    if (!manifest.ok) throw new Error('Could not load the FrameLab offline manifest.');
    const { version, assets } = await manifest.json();
    if (version !== query.get('v')) throw new Error('FrameLab changed while preparing offline files.');
    const cache = await caches.open(name);
    const required = [...pages, ...assets, ...coreFiles.filter((path) => path.startsWith('ffmpeg/'))];
    await cache.addAll(required.map((path) => new Request(new URL(path, scope), { cache: 'reload' })));
    await cache.add(new URL('wasm-benchmark.json', scope)).catch(() => undefined);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const older = (await caches.keys()).filter((key) => key.startsWith(prefix) && key !== name);
    for (const key of older.slice(0, -1)) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const relative = new URL(request.url).pathname.slice(new URL(scope).pathname.length);
  const page = relative || 'index.html';
  if (request.mode === 'navigate' && pages.includes(page)) {
    // A cached shell and its pinned asset set stay together across deployments.
    event.respondWith(caches.open(name).then(async (cache) => (await cache.match(new URL(page, scope))) ?? fetch(request)));
  } else if (coreFiles.includes(relative) || relative.startsWith('assets/')) {
    // The preloaded files are public, immutable and fetched from this origin.
    // Vite adds Vary: Origin even for these static responses.
    const options = { ignoreSearch: true, ignoreVary: true };
    event.respondWith(caches.open(name).then(async (cache) => (await cache.match(request, options))
      ?? (relative.startsWith('assets/') ? await caches.match(request, options) : undefined) ?? fetch(request)));
  }
});
