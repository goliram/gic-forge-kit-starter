// Runs the init script against a temporary copy of the template and checks the result.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const template = resolve(import.meta.dirname, '..');
const copy = () => {
  const dir = mkdtempSync(join(tmpdir(), 'gfk-init-'));
  cpSync(template, dir, { recursive: true, filter: (s) => !/node_modules|[\\/]dist[\\/]?|[\\/]\.git([\\/]|$)|[\\/]release|\.angular/.test(s.slice(template.length)) });
  return dir;
};
const init = (dir, ...flags) =>
  execFileSync(process.execPath, [join(dir, 'scripts/init.mjs'), ...flags], { cwd: dir, env: { ...process.env, GFK_INIT_ROOT: dir }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const read = (dir, f) => readFileSync(join(dir, f), 'utf8');

test('initialises the project from flags', () => {
  const dir = copy();
  try {
    init(dir, '--name', 'trade-portal', '--title', 'Trade Portal', '--description', 'Bookings for the trading desk', '--prefix', 'tp', '--author', 'Markets IT', '--port', '9090', '--base-path', '/trade', '--instances', 'max', '--repo', 'https://bitbucket.example.com/scm/mkt/trade-portal.git', '--yes');
    const pkg = JSON.parse(read(dir, 'package.json'));
    assert.equal(pkg.name, 'trade-portal');
    assert.equal(pkg.description, 'Bookings for the trading desk');
    assert.equal(pkg.author, 'Markets IT');
    assert.equal(pkg.repository.url, 'https://bitbucket.example.com/scm/mkt/trade-portal.git');
    assert.equal(pkg.scripts.init, undefined);
    assert.equal(pkg.scripts['pm2:logs'], 'pm2 logs trade-portal');
    const ng = JSON.parse(read(dir, 'angular.json'));
    assert.ok(ng.projects['trade-portal']);
    assert.equal(ng.projects['gfk-starter'], undefined);
    assert.equal(ng.projects['trade-portal'].prefix, 'tp');
    assert.equal(ng.projects['trade-portal'].architect.serve.configurations.production.buildTarget, 'trade-portal:build:production');
    const eco = read(dir, 'ecosystem.config.cjs');
    assert.match(eco, /const NAME = 'trade-portal';/);
    assert.match(eco, /const PORT = 9090;/);
    assert.match(eco, /const BASE_PATH = '\/trade\/';/);
    assert.match(eco, /const INSTANCES = 'max';/);
    assert.match(read(dir, 'src/index.html'), /<title>Trade Portal<\/title>/);
    assert.match(read(dir, 'src/app/core/app-info.ts'), /Bookings for the trading desk/);
    assert.match(read(dir, 'README.md'), /# Trade Portal/);
    assert.ok(!read(dir, 'Jenkinsfile').includes('gfk-starter'));
    assert.ok(existsSync(join(dir, '.gfk-starter.json')));
    assert.ok(!existsSync(join(dir, 'scripts/init.mjs')));
    assert.throws(() => init(dir, '--yes'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('rejects invalid input', () => {
  const dir = copy();
  try {
    assert.throws(() => init(dir, '--name', 'Bad Name', '--yes'), /lowercase letters/);
    assert.throws(() => init(dir, '--name', 'ok', '--port', '70000', '--yes'), /between 1 and 65535/);
    assert.ok(existsSync(join(dir, 'scripts/init.mjs')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('dry run writes nothing', () => {
  const dir = copy();
  try {
    const out = init(dir, '--name', 'demo', '--yes', '--dry-run');
    assert.match(out, /would update/);
    assert.equal(JSON.parse(read(dir, 'package.json')).name, 'gfk-starter');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
