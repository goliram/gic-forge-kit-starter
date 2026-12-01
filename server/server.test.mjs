import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp, normaliseBasePath, runtimeConfigFromEnv } from './app.mjs';

let dir;
let server;
let base;

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'gfk-dist-'));
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'index.html'), '<!doctype html><html><head><base href="/"><script>window.x=1</script></head><body>app</body></html>');
  writeFileSync(join(dir, 'main-ABCD1234.js'), 'console.log(1)');
  writeFileSync(join(dir, 'favicon.svg'), '<svg/>');
  const app = createApp({ distDir: dir, basePath: '/portal', env: { APP_API_BASE_URL: 'https://api.test', APP_FEATURE_X: 'true', APP_ENV_NAME: 'UAT' } });
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

test('normalises base paths', () => {
  assert.equal(normaliseBasePath('/'), '/');
  assert.equal(normaliseBasePath('portal'), '/portal/');
  assert.equal(normaliseBasePath('/a/b/'), '/a/b/');
});

test('maps APP_* env vars to camelCase runtime config', () => {
  assert.deepEqual(runtimeConfigFromEnv({ APP_API_BASE_URL: 'x', APP_RETRIES: '3', APP_FLAGS: '["a"]', OTHER: 'no' }), { apiBaseUrl: 'x', retries: 3, flags: ['a'] });
});

test('serves index.html with rewritten base href for deep links', async () => {
  const res = await fetch(`${base}/portal/orders/42`, { headers: { accept: 'text/html' } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-cache');
  assert.match(await res.text(), /<base href="\/portal\/">/);
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /script-src 'self' 'sha256-/);
  assert.match(csp, /frame-ancestors 'none'/);
});

test('hashed assets are immutable, others revalidate', async () => {
  const hashed = await fetch(`${base}/portal/main-ABCD1234.js`);
  assert.equal(hashed.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  const plain = await fetch(`${base}/portal/favicon.svg`);
  assert.equal(plain.headers.get('cache-control'), 'no-cache');
});

test('missing files return 404 instead of index.html', async () => {
  const res = await fetch(`${base}/portal/missing.js`);
  assert.equal(res.status, 404);
});

test('health and runtime config', async () => {
  const health = await (await fetch(`${base}/portal/health`)).json();
  assert.equal(health.status, 'ok');
  const config = await (await fetch(`${base}/portal/config.json`)).json();
  assert.equal(config.apiBaseUrl, 'https://api.test');
  assert.equal(config.featureX, true);
  assert.equal(config.envName, 'UAT');
});

test('root redirects to the base path', async () => {
  const res = await fetch(`${base}/`, { redirect: 'manual' });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/portal/');
});
