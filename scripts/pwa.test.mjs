import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

test('the shipped worker removes its own offline caches and unregisters', async () => {
  const handlers = {};
  const scope = 'https://example.test/game/';
  const deleted = [];
  let skippedWaiting = false;
  let unregistered = false;
  vm.runInNewContext(readFileSync('dist/sw.js', 'utf8'), {
    self: {
      registration: { scope, async unregister() { unregistered = true; } },
      async skipWaiting() { skippedWaiting = true; },
      addEventListener(type, handler) { handlers[type] = handler; },
    },
    caches: {
      async keys() { return [`detective-${scope}|old`, `detective-${scope}|new`, 'detective-https://example.test/other/|x', 'other-app']; },
      async delete(key) { deleted.push(key); },
    },
  });
  handlers.install({});
  assert.equal(skippedWaiting, true);
  let pending;
  handlers.activate({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.deepEqual(deleted, [`detective-${scope}|old`, `detective-${scope}|new`]);
  assert.equal(unregistered, true);
  assert.equal(handlers.fetch, undefined, 'the worker must never answer requests');
});

test('manifest supplies install icons and stable scope', () => {
  const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.id, './');
  for (const icon of manifest.icons) assert.ok(existsSync(`dist/${icon.src}`));
  assert.ok(manifest.icons.some(icon => icon.sizes === '192x192'));
  assert.ok(manifest.icons.some(icon => icon.sizes === '512x512' && icon.purpose === 'maskable'));
});
