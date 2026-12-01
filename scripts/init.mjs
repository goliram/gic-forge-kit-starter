#!/usr/bin/env node
// Turns the starter into your project: name, title, description, Angular prefix, pm2 port/base path/instances,
// author, repository. Zero dependencies – Node built-ins only, works on Windows, macOS and Linux.
//
//   npm run init                                   # interactive
//   npm run init -- --name trade-portal --title "Trade Portal" --description "…" --yes
//   npm run init -- --help
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { execSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { join, resolve } from 'node:path';

const root = resolve(process.env.GFK_INIT_ROOT ?? '.');
const p = (f) => join(root, f);
const cfg = JSON.parse(readFileSync(p('scripts/init.config.json'), 'utf8'));
const cur = cfg.current;

const { values: args } = parseArgs({
  options: {
    name: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    prefix: { type: 'string' },
    author: { type: 'string' },
    port: { type: 'string' },
    'base-path': { type: 'string' },
    instances: { type: 'string' },
    repo: { type: 'string' },
    'git-init': { type: 'boolean' },
    install: { type: 'boolean' },
    yes: { type: 'boolean', short: 'y' },
    'dry-run': { type: 'boolean' },
    'keep-script': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  },
  strict: true,
});

if (args.help) {
  console.log(`Usage: npm run init -- [options]
  --name <kebab-case>      project / package / pm2 name        (e.g. trade-portal)
  --title <text>           display title                        (e.g. "Trade Portal")
  --description <text>     one-line description
  --prefix <letters>       Angular selector prefix              (default app)
  --author <text>          team or author
  --port <number>          port the pm2 server listens on      (default 8080)
  --base-path <path>       URL path the app is served under    (default /)
  --instances <n|max>      pm2 cluster instances               (default 2)
  --repo <url>             git remote for the new project
  --git-init               start a fresh git history
  --install                run npm install afterwards
  -y, --yes                accept defaults for anything not given
  --dry-run                show what would change, write nothing`);
  process.exit(0);
}

if (existsSync(p('.gfk-starter.json'))) {
  console.error('✖ This project is already initialised (.gfk-starter.json exists).');
  process.exit(1);
}

// ---------- validation ----------
const rules = {
  name: (v) => (/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(v) && v.length <= 50 ? null : 'lowercase letters, digits and single hyphens, starting with a letter (max 50)'),
  title: (v) => (v.trim().length >= 2 && v.length <= 60 ? null : '2–60 characters'),
  description: (v) => (v.trim().length >= 3 && v.length <= 200 && !/[\r\n]/.test(v) ? null : '3–200 characters, one line'),
  prefix: (v) => (/^[a-z][a-z0-9]{0,9}$/.test(v) ? null : 'lowercase letters/digits, starting with a letter (max 10)'),
  author: (v) => (v.length <= 100 && !/[\r\n]/.test(v) ? null : 'max 100 characters, one line'),
  port: (v) => (/^\d+$/.test(v) && +v >= 1 && +v <= 65535 ? null : 'a number between 1 and 65535'),
  basePath: (v) => (/^\/(?:[A-Za-z0-9._~-]+\/?)*$/.test(v) ? null : 'starts with "/", e.g. / or /trade-portal/'),
  instances: (v) => (v === 'max' || (/^\d+$/.test(v) && +v >= 1 && +v <= 64) ? null : 'a number 1–64 or "max"'),
  repo: (v) => (v === '' || /^(https:\/\/|git@|ssh:\/\/)\S+$/.test(v) ? null : 'an https://, ssh:// or git@ URL'),
};
const titleCase = (s) => s.replace(/-+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// ---------- questions ----------
const questions = [
  { key: 'name', flag: 'name', label: 'Project name (kebab-case)', def: () => 'my-app' },
  { key: 'title', flag: 'title', label: 'Display title', def: (a) => titleCase(a.name) },
  { key: 'description', flag: 'description', label: 'Description', def: (a) => `${a.title} – built with GIC Forge Kit` },
  { key: 'prefix', flag: 'prefix', label: 'Angular selector prefix', def: () => 'app' },
  { key: 'author', flag: 'author', label: 'Team / author', def: () => '' },
  { key: 'port', flag: 'port', label: 'Server port (pm2)', def: () => String(cur.port) },
  { key: 'basePath', flag: 'base-path', label: 'Base path the app is served under', def: () => '/' },
  { key: 'instances', flag: 'instances', label: 'pm2 instances (number or "max")', def: () => String(cur.instances) },
  { key: 'repo', flag: 'repo', label: 'Git remote URL (optional)', def: () => '' },
];

const interactive = !args.yes && process.stdin.isTTY;
const rl = interactive || (!args.yes && !process.stdin.isTTY) ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const answers = {};

console.log('\n  GIC Forge Kit – new project\n');
for (const q of questions) {
  const given = args[q.flag];
  const def = q.def(answers);
  if (given !== undefined) {
    const err = rules[q.key](given);
    if (err) fail(`--${q.flag}: ${err}`);
    answers[q.key] = given;
    continue;
  }
  if (args.yes || !rl) {
    answers[q.key] = def;
    continue;
  }
  for (;;) {
    const raw = (await rl.question(`  ? ${q.label}${def ? ` (${def})` : ''}: `)).trim();
    const v = raw || def;
    const err = rules[q.key](v);
    if (!err) {
      answers[q.key] = v;
      break;
    }
    console.log(`    ✖ ${err}`);
  }
}
let gitInit = args['git-init'] ?? false;
let install = args.install ?? false;
if (rl && args['git-init'] === undefined) gitInit = /^y/i.test((await rl.question('  ? Start a fresh git history? (y/N): ')).trim());
if (rl && args.install === undefined) install = /^y/i.test((await rl.question('  ? Run npm install now? (y/N): ')).trim());
rl?.close();
if (answers.basePath !== '/' && !answers.basePath.endsWith('/')) answers.basePath += '/';

function fail(msg) {
  console.error(`✖ ${msg}`);
  process.exit(1);
}

// ---------- apply ----------
const changes = [];
const edit = (file, fn) => {
  const path = p(file);
  if (!existsSync(path)) return;
  const before = readFileSync(path, 'utf8');
  const after = fn(before);
  if (after !== before) {
    changes.push(file);
    if (!args['dry-run']) writeFileSync(path, after);
  }
};
const replaceAll = (s, from, to) => s.split(from).join(to);

// 1. JSON files first (structured edits)
edit('package.json', (s) => {
  const pkg = JSON.parse(s);
  pkg.name = answers.name;
  pkg.description = answers.description;
  pkg.author = answers.author;
  if (answers.repo) pkg.repository = { type: 'git', url: answers.repo };
  delete pkg.scripts.init;
  delete pkg.scripts['test:init'];
  pkg.scripts['pm2:logs'] = `pm2 logs ${answers.name}`;
  return JSON.stringify(pkg, null, 2) + '\n';
});
edit('angular.json', (s) => {
  const ng = JSON.parse(replaceAll(s, `${cur.name}:`, `${answers.name}:`));
  ng.projects[answers.name] = ng.projects[cur.name];
  if (answers.name !== cur.name) delete ng.projects[cur.name];
  ng.projects[answers.name].prefix = answers.prefix;
  return JSON.stringify(ng, null, 2) + '\n';
});
edit('server/package.json', (s) => {
  const pkg = JSON.parse(s);
  pkg.name = `${answers.name}-server`;
  return JSON.stringify(pkg, null, 2) + '\n';
});

// 2. pm2 settings
edit('ecosystem.config.cjs', (s) =>
  s
    .replace(/const NAME = '[^']*';/, `const NAME = '${answers.name}';`)
    .replace(/const PORT = \d+;/, `const PORT = ${Number(answers.port)};`)
    .replace(/const BASE_PATH = '[^']*';/, `const BASE_PATH = '${answers.basePath}';`)
    .replace(/const INSTANCES = [^;]+;/, `const INSTANCES = ${answers.instances === 'max' ? "'max'" : Number(answers.instances)};`),
);

// 3. Plain text replacements in the remaining files
for (const file of cfg.textFiles) {
  if (['package.json', 'angular.json', 'server/package.json', 'ecosystem.config.cjs'].includes(file)) continue;
  edit(file, (s) => {
    let out = replaceAll(s, cur.title, answers.title);
    out = replaceAll(out, cur.description, answers.description);
    out = replaceAll(out, cur.name, answers.name);
    if (file === 'src/index.html') out = out.replace(/<base href="[^"]*"\s*\/?>/, '<base href="/">');
    return out;
  });
}

if (args['dry-run']) {
  console.log('\n  Dry run – would update:\n' + changes.map((c) => `    • ${c}`).join('\n'));
  console.log('\n  Answers:', answers);
  process.exit(0);
}

writeFileSync(
  p('.gfk-starter.json'),
  JSON.stringify({ template: 'gic-forge-kit-starter', templateVersion: cfg.templateVersion, initialisedAt: new Date().toISOString(), name: answers.name }, null, 2) + '\n',
);
console.log(`\n  ✔ Updated ${changes.length} files`);

if (!args['keep-script']) for (const f of cfg.removeAfterInit) rmSync(p(f), { force: true });
console.log('  ✔ Removed the init script');

const run = (cmd) => execSync(cmd, { cwd: root, stdio: 'inherit' });
if (gitInit) {
  rmSync(p('.git'), { recursive: true, force: true });
  run('git init -q -b main');
  run('git add -A');
  run(`git commit -q -m "chore: initialise ${answers.name} from gic-forge-kit-starter ${cfg.templateVersion}"`);
  if (answers.repo) run(`git remote add origin "${answers.repo}"`);
  console.log(`  ✔ Fresh git history${answers.repo ? ` (origin → ${answers.repo})` : ''}`);
}
if (install) {
  run('npm install');
  console.log('  ✔ Dependencies installed');
}

console.log(`
  Next steps
    npm start                 → http://localhost:4200  (dev server)
    npm run build && npm run serve:prod  → http://localhost:${answers.port}${answers.basePath}
    npm run pm2:start         → run under pm2 (${answers.instances} instances, port ${answers.port})
`);
