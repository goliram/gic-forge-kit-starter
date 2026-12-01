#!/usr/bin/env node
// Creates release/<name>-<version>.tgz with everything a server needs: the built app, the Node server
// (with its lockfile, without node_modules) and the pm2 ecosystem file.
// On the server:  tar xzf … && (cd server && npm ci --omit=dev) && pm2 startOrReload ecosystem.config.cjs --env production
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (!existsSync('dist/app/browser/index.html')) {
  console.error('✖ dist/app/browser not found – run "npm run build" first.');
  process.exit(1);
}
const name = `${pkg.name}-${pkg.version}`;
const stage = join('release', name);
rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
cpSync('dist/app', join(stage, 'dist/app'), { recursive: true });
cpSync('server', join(stage, 'server'), { recursive: true, filter: (src) => !src.includes('node_modules') && !src.endsWith('.test.mjs') });
cpSync('ecosystem.config.cjs', join(stage, 'ecosystem.config.cjs'));
writeFileSync(join(stage, 'package.json'), JSON.stringify({ name: pkg.name, version: pkg.version, private: true, description: pkg.description }, null, 2) + '\n');
writeFileSync(
  join(stage, 'DEPLOY.md'),
  `# ${pkg.name} ${pkg.version}\n\n\`\`\`bash\ncd server && npm ci --omit=dev && cd ..\npm2 startOrReload ecosystem.config.cjs --env production --update-env\npm2 save\ncurl -f http://localhost:$PORT/health\n\`\`\`\n`,
);
execFileSync('tar', ['-czf', `${name}.tgz`, name], { cwd: 'release', stdio: 'inherit' });
rmSync(stage, { recursive: true, force: true });
console.log(`✔ release/${name}.tgz`);
