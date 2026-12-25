import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

test('production worker caches build and serves offline within a subpath', async () => {
  const handlers = {};
  const scope = 'https://example.test/game/';
  const stored = new Map();
  const deleted = [];
  let claimed = false;
  let network = 0;
  let online = false;
  let skippedWaiting = false;
  let networkStatus = 200;
  const downloaded = [];
  // The previous version holds one file that did not change and one that did.
  const revisions = Object.fromEntries(JSON.parse(/const ASSETS = (.*);/.exec(readFileSync('dist/sw.js', 'utf8'))[1]));
  const [unchanged, changed] = Object.keys(revisions).filter(path => path.endsWith('.js'));
  const oldFiles = new Map([
    [`${scope}__revisions.json`, { json: async () => ({ [unchanged]: revisions[unchanged], [changed]: 'older' }) }],
    [scope + unchanged, { url: scope + unchanged }],
    [scope + changed, { url: scope + changed }],
  ]);
  const oldCache = { async match(url) { return oldFiles.get(url); } };
  const cache = {
    async put(url, response) { stored.set(url, response); },
    async match(request, options) {
      assert.equal(options?.ignoreVary, true, 'a Vary header from the host must not hide a cached file');
      return stored.get(typeof request === 'string' ? request : request.url ?? request.href);
    },
  };
  vm.runInNewContext(readFileSync('dist/sw.js', 'utf8'), {
    URL, Request, Response,
    self: { registration: { scope }, location: { origin: 'https://example.test' },
      async skipWaiting() { skippedWaiting = true; },
      clients: { async claim() { claimed = true; } },
      addEventListener(type, handler) { handlers[type] = handler; } },
    caches: { async open(key) { return key.endsWith('|old') ? oldCache : cache; }, async keys() { return [`detective-${scope}|old`, 'other-app']; },
      async delete(key) { deleted.push(key); } },
    fetch: async request => {
      if (request.cache === 'reload') {
        assert.ok(existsSync(`dist/${new URL(request.url).pathname.slice(6)}`));
        downloaded.push(request.url);
        return { url: request.url, ok: true };
      }
      network++;
      if (!online) throw Error('offline');
      assert.equal(request.cache, 'no-cache');
      return { url: request.url, ok: networkStatus === 200, status: networkStatus };
    },
  });
  let pending;
  handlers.install({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.equal(skippedWaiting, true);
  assert.ok(stored.has(`${scope}index.html`));
  assert.ok(stored.has(scope + unchanged));
  assert.ok(!downloaded.includes(scope + unchanged), 'an update must reuse unchanged files');
  assert.ok(downloaded.includes(scope + changed), 'an update must download changed files');
  assert.ok(![...stored.keys()].some(key => /\.(woff|wav)$/.test(key)), 'legacy fonts and raw audio stay out of the offline cache');
  assert.ok([...stored.keys()].some(key => key.endsWith('.js')));
  assert.ok([...stored.keys()].some(key => key.endsWith('.woff2')));
  handlers.activate({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.equal(claimed, true);
  assert.deepEqual(deleted, [`detective-${scope}|old`]);
  const navigation = { url: `${scope}level/2`, method: 'GET', mode: 'navigate' };
  // Native Request cannot construct a navigation request outside a browser.
  // Supply the URL coercion used by the generated worker's Request constructor.
  navigation.toString = () => navigation.url;
  handlers.fetch({ request: navigation, respondWith(promise) { pending = promise; } });
  assert.equal((await pending).url, `${scope}index.html`);
  const asset = [...stored.keys()].find(key => key.endsWith('.js'));
  handlers.fetch({ request: new Request(asset), respondWith(promise) { pending = promise; } });
  assert.equal((await pending).url, asset);
  assert.equal(network, 1);
  const clip = [...stored.keys()].find(key => key.endsWith('.mp3'));
  handlers.fetch({ request: new Request(clip), respondWith(promise) { pending = promise; } });
  assert.equal((await pending).url, clip);
  assert.equal(network, 1, 'voice clips must play from the cache without a network check');
  online = true;
  handlers.fetch({ request: navigation, respondWith(promise) { pending = promise; } });
  assert.equal((await pending).url, navigation.url, 'online navigation must bypass cached HTML');
  const publicAsset = new Request(`${scope}manifest.webmanifest`);
  handlers.fetch({ request: publicAsset, respondWith(promise) { pending = promise; } });
  assert.equal((await pending).url, publicAsset.url);
  assert.equal(network, 3, 'unhashed public assets must use the network too');
  networkStatus = 503;
  handlers.fetch({ request: navigation, respondWith(promise) { pending = promise; } });
  assert.equal((await pending).url, `${scope}index.html`, 'server errors fall back to the offline build');
  handlers.fetch({ request: new Request('https://external.test/image'), respondWith() { assert.fail('external request intercepted'); } });
});

test('production worker serves 206 Partial Content for video Range requests', async () => {
  const handlers = {};
  const scope = 'https://example.test/game/';
  const mp4Url = `${scope}assets/office-server-clip-12345678.mp4`;
  const fakeBytes = new Uint8Array([10, 20, 30, 40, 50, 60]).buffer;
  const cache = {
    async match(request) {
      const url = typeof request === 'string' ? request : request.url;
      if (url !== mp4Url) return undefined;
      return new Response(fakeBytes, { status: 200, headers: { 'Content-Type': 'video/mp4' } });
    },
  };
  vm.runInNewContext(readFileSync('dist/sw.js', 'utf8'), {
    URL, Request, Response,
    self: {
      registration: { scope },
      location: { origin: 'https://example.test' },
      addEventListener(type, handler) { handlers[type] = handler; },
    },
    caches: { async open() { return cache; } },
    fetch: async () => { throw new Error('should serve from cache'); },
  });
  let pending;
  handlers.fetch({
    request: new Request(mp4Url, { headers: { Range: 'bytes=1-4' } }),
    respondWith(promise) { pending = promise; },
  });
  const res = await pending;
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('Content-Range'), 'bytes 1-4/6');
  assert.equal(res.headers.get('Accept-Ranges'), 'bytes');
  assert.equal(res.headers.get('Content-Type'), 'video/mp4');
  assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [20, 30, 40, 50]);
});

test('manifest supplies install icons and stable scope', () => {
  const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.id, './');
  for (const icon of manifest.icons) assert.ok(existsSync(`dist/${icon.src}`));
  assert.ok(manifest.icons.some(icon => icon.sizes === '192x192'));
  assert.ok(manifest.icons.some(icon => icon.sizes === '512x512' && icon.purpose === 'maskable'));
});
