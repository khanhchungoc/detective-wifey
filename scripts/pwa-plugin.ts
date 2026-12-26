import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Cache the complete emitted build, including lazy chunks, media and fonts.
 * Each file carries its own content hash, so an update downloads only the files that changed.
 */
export function pwaPlugin(): Plugin {
  let output = '';
  return {
    name: 'detective-offline',
    apply: 'build',
    configResolved(config) { output = config.build.outDir; },
    closeBundle() {
      const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
        .flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
      const files = walk(output).filter(path => !/\.(map|woff)$/.test(path) && relative(output, path) !== 'sw.js').sort();
      const hash = createHash('sha256');
      const assets = files.map(file => {
        const path = relative(output, file).replaceAll('\\', '/');
        const revision = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16);
        hash.update(path).update(revision);
        return [path, revision];
      });
      const version = hash.digest('hex').slice(0, 16);
      writeFileSync(join(output, 'sw.js'), `
const PREFIX = 'detective-' + self.registration.scope + '|';
const CACHE = PREFIX + '${version}';
const ASSETS = ${JSON.stringify(assets)};
const REVISIONS = new URL('__revisions.json', self.registration.scope).href;
const BATCH = 4;
// Each file has one exact version, so a host's Vary header must not hide it (it would break offline start).
const ANY_VARY = { ignoreVary: true };
// Fingerprinted files and voice clips never change under a running build, so the cache answers first.
const isStable = path => /\\/assets\\/[^/]+-[\\w-]{8,}\\.[^/]+$|\\/audio\\/.+\\.(mp3|ogg)$/.test(path);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.put(REVISIONS, new Response(JSON.stringify(Object.fromEntries(ASSETS))));
    const previous = [];
    for (const key of await caches.keys()) {
      if (!key.startsWith(PREFIX) || key === CACHE) continue;
      const old = await caches.open(key);
      const saved = await old.match(REVISIONS);
      if (saved) previous.push({ old, revisions: await saved.json() });
    }
    const store = async ([path, revision]) => {
      const url = new URL(path, self.registration.scope).href;
      if (await cache.match(url, ANY_VARY)) return; // Kept from an interrupted install.
      for (const { old, revisions } of previous) {
        const kept = revisions[path] === revision && await old.match(url);
        if (kept) return cache.put(url, kept);
      }
      const response = await fetch(new Request(url, { cache: 'reload' }));
      if (!response.ok) throw new Error('Offline cache failed: ' + path);
      return cache.put(url, response);
    };
    // Small batches leave network and CPU time for the game that is already on screen.
    for (let i = 0; i < ASSETS.length; i += BATCH) await Promise.all(ASSETS.slice(i, i + BATCH).map(store));
    await self.skipWaiting();
  })());
});
// Activate completed builds without requiring every app window to close.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (event.request.mode === 'navigate') {
      try {
        const response = await fetch(new Request(event.request, { cache: 'no-cache' }));
        if (response.ok) return response;
      } catch { /* Offline: use the complete precached build. */ }
      return (await cache.match(new URL('index.html', self.registration.scope), ANY_VARY)) || fetch(event.request);
    }
    // Handle HTTP Range requests on precached fingerprinted assets (required by iOS Safari <video>).
    const rangeHeader = event.request.headers && typeof event.request.headers.get === 'function'
      ? event.request.headers.get('range')
      : null;
    if (rangeHeader && isStable(url.pathname)) {
      const full = (await cache.match(event.request.url, ANY_VARY)) || (await fetch(new Request(event.request.url)));
      if (full && full.ok && typeof full.arrayBuffer === 'function' && typeof Response === 'function') {
        const buf = await full.arrayBuffer();
        const total = buf.byteLength;
        const match = /^bytes=(\\d*)-(\\d*)$/i.exec(rangeHeader.trim());
        let start = 0;
        let end = total - 1;
        if (match) {
          if (match[1] === '' && match[2] !== '') {
            const suffix = Number(match[2]);
            start = Math.max(0, total - suffix);
          } else {
            start = match[1] ? Number(match[1]) : 0;
            end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
          }
        }
        if (start >= total || start > end) {
          return new Response(null, {
            status: 416,
            statusText: 'Range Not Satisfiable',
            headers: { 'Content-Range': 'bytes */' + total },
          });
        }
        const sliced = buf.slice(start, end + 1);
        const contentType = (full.headers && typeof full.headers.get === 'function' && full.headers.get('Content-Type'))
          || (url.pathname.endsWith('.mp4') ? 'video/mp4' : 'application/octet-stream');
        return new Response(sliced, {
          status: 206,
          statusText: 'Partial Content',
          headers: {
            'Content-Type': contentType,
            'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
            'Content-Length': String(sliced.byteLength),
            'Accept-Ranges': 'bytes',
          },
        });
      }
    }
    if (isStable(url.pathname)) {
      return (await cache.match(event.request, ANY_VARY)) || fetch(event.request);
    }
    try {
      const response = await fetch(new Request(event.request, { cache: 'no-cache' }));
      if (response.ok) return response;
    } catch { /* Offline: fall back to the installed asset. */ }
    return (await cache.match(event.request, ANY_VARY)) || fetch(event.request);
  })());
});
`);
    },
  };
}
