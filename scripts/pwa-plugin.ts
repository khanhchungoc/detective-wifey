import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

/** Cache the complete emitted build, including lazy chunks, media and fonts. */
export function pwaPlugin(): Plugin {
  let output = '';
  return {
    name: 'detective-offline',
    apply: 'build',
    configResolved(config) { output = config.build.outDir; },
    closeBundle() {
      const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
        .flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
      const files = walk(output).filter(path => !path.endsWith('.map') && relative(output, path) !== 'sw.js').sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(relative(output, file)).update(readFileSync(file));
      const version = hash.digest('hex').slice(0, 16);
      const assets = files.map(file => relative(output, file).replaceAll('\\', '/'));
      writeFileSync(join(output, 'sw.js'), `
const PREFIX = 'detective-' + self.registration.scope + '|';
const CACHE = PREFIX + '${version}';
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    ASSETS.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }))
  )).then(() => self.skipWaiting()));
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
      return (await cache.match(new URL('index.html', self.registration.scope))) || fetch(event.request);
    }
    // Handle HTTP Range requests on precached fingerprinted assets (required by iOS Safari <video>).
    const rangeHeader = event.request.headers && typeof event.request.headers.get === 'function'
      ? event.request.headers.get('range')
      : null;
    if (rangeHeader && /\\/assets\\/[^/]+-[\\w-]{8,}\\.[^/]+$/.test(url.pathname)) {
      const full = (await cache.match(event.request.url)) || (await fetch(new Request(event.request.url)));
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
    // Only fingerprinted assets are safe to serve cache-first across deployments.
    if (/\\/assets\\/[^/]+-[\\w-]{8,}\\.[^/]+$/.test(url.pathname)) {
      return (await cache.match(event.request)) || fetch(event.request);
    }
    try {
      const response = await fetch(new Request(event.request, { cache: 'no-cache' }));
      if (response.ok) return response;
    } catch { /* Offline: fall back to the installed asset. */ }
    return (await cache.match(event.request)) || fetch(event.request);
  })());
});
`);
    },
  };
}
