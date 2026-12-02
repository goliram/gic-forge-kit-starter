#!/usr/bin/env node
// Copies freshly packed @gic-forge-kit tarballs into vendor/ and points package.json at them.
// Usage: npm run sync-kit -- [path-to-tarballs]   (default ../gic-forge-kit/dist-packages)
// Create the tarballs in the monorepo with: rush build && rush publish --pack --include-all --publish --release-folder dist-packages
// Once the packages are on a registry (npmjs / JFrog), replace the file: entries with versions and delete vendor/.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execSync } from 'node:child_process';

const src = resolve(process.argv[2] ?? '../gic-forge-kit/dist-packages');
const tarballs = existsSync(src) ? readdirSync(src).filter((f) => /^gic-forge-kit-(styles|js-utils|ngx)-.*\.tgz$/.test(f)) : [];
if (!tarballs.length) {
  console.error(`✖ no gic-forge-kit-*.tgz files in ${src}. Pack the monorepo first (see the comment at the top of this script).`);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const updates = tarballs.map((file) => ({ file, name: '@gic-forge-kit/' + file.replace(/^gic-forge-kit-/, '').replace(/-\d+\.\d+\.\d+.*\.tgz$/, '') }));

mkdirSync('vendor', { recursive: true });
for (const f of readdirSync('vendor')) if (f.endsWith('.tgz')) rmSync(join('vendor', f));
for (const { file, name } of updates) {
  copyFileSync(join(src, file), join('vendor', file));
  const section = ['dependencies', 'devDependencies'].find((s) => pkg[s]?.[name]) ?? 'dependencies';
  pkg[section] ??= {};
  pkg[section][name] = `file:vendor/${file}`;
  console.log(`✔ ${name} → vendor/${file} (${section})`);
}
writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');

// Same file name, new content: drop the old lockfile entries so npm does not fail the integrity check.
if (existsSync('package-lock.json')) {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  for (const { name } of updates) delete lock.packages?.[`node_modules/${name}`];
  writeFileSync('package-lock.json', JSON.stringify(lock, null, 2) + '\n');
}
rmSync('node_modules/@gic-forge-kit', { recursive: true, force: true });
execSync('npm install --no-audit --no-fund', { stdio: 'inherit' });
