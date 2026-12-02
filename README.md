# GIC Forge Kit Starter

Starter application built with GIC Forge Kit

Angular 22 + **GIC Forge Kit** (`@gic-forge-kit/ngx`, `/styles`, `/js-utils`), served in production by a small Node server under **pm2**.

## 1. Create your project

Once the GIC Forge Kit packages are on the registry (JFrog), one command does everything below:

```bash
npm create @gic-forge-kit/app@latest my-app
```

Until then, or to do it by hand:

```bash
git clone <this repo url> my-app
cd my-app
npm install
npm run init        # asks for name, title, description, prefix, port, base path, pm2 instances, repo…
```

Non-interactive (CI or scripted):

```bash
npm run init -- --name trade-portal --title "Trade Portal" --description "Bookings for the trading desk" --port 8080 --base-path / --git-init --yes
```

`init` updates `package.json`, `angular.json`, `ecosystem.config.cjs`, `index.html`, this README, the Jenkinsfile and Sonar config, then deletes itself. Run `npm run init -- --help` for all options.

## 2. Develop

| Command | What it does |
|---|---|
| `npm start` | Dev server on http://localhost:4200 (runtime config from `public/config.json`) |
| `npm test` | Unit tests (Vitest) |
| `npm run test:server` | Tests for the production server |
| `npm run build` | Production build → `dist/app/browser` |
| `npm run serve:prod` | Run the production server locally on http://localhost:8080 (no pm2 needed) |

Project layout:

```
src/app/
  app.ts                 shell: app bar + navigation rail (bottom bar on mobile)
  app.routes.ts          lazy-loaded pages
  core/app-info.ts       title / description (set by init)
  core/runtime-config.ts loads /config.json at start-up
  data/                  example service + demo data – replace with your API
  pages/                 dashboard, orders (data table), customer form, 404
server/                  Express server pm2 runs (SPA fallback, caching, /health, /config.json, security headers, /api proxy)
ecosystem.config.cjs     pm2 apps file – DEV / UAT / PROD settings
```

## 3. Run with pm2

pm2 is already installed on the servers. The project ships a ready `ecosystem.config.cjs`.

```bash
npm run build
pm2 start ecosystem.config.cjs                       # development settings
pm2 start ecosystem.config.cjs --env uat             # UAT settings
pm2 startOrReload ecosystem.config.cjs --env production --update-env
pm2 save
curl http://localhost:8080/health
```

**One build for every environment.** The Angular app reads `/config.json` at start-up; the server builds it from the `APP_*` variables in `ecosystem.config.cjs` (`APP_API_BASE_URL` → `apiBaseUrl`). Promote the same artifact DEV → UAT → PROD and only change pm2 env.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 8080 | Port to listen on |
| `BASE_PATH` | `/` | Serve the app under a sub-path, e.g. `/trade/` (the server rewrites `<base href>`) |
| `APP_*` | – | Exposed to the app via `/config.json` |
| `API_PROXY_TARGET`, `API_PROXY_PATH` | –, `/api` | Proxy API calls through the same origin (no CORS) |
| `CSP_CONNECT_SRC` | – | Extra origins the browser may call |
| `DIST_DIR` | `dist/app/browser` | Where the built app lives |

TLS, HSTS and client IPs are handled by the load balancer (`trust proxy` is on).

## 4. Release and deploy

```bash
npm run build && npm run package        # → release/<name>-<version>.tgz
```
On the server:
```bash
tar xzf <name>-<version>.tgz && cd <name>-<version>
(cd server && npm ci --omit=dev)
pm2 startOrReload ecosystem.config.cjs --env production --update-env && pm2 save
```
- **Trial (GitHub):** `.github/workflows/ci.yml` builds, tests and uploads the release tarball as a workflow artifact.
- **Organisation:** `Jenkinsfile` builds, tests, runs SonarQube, uploads the tarball to **JFrog Artifactory** and deploys with pm2 (DEV automatic, UAT/PROD with approval).

## Where GIC Forge Kit comes from

During the trial the three kit packages install from `vendor/*.tgz`. When they are on a registry (the org's JFrog), set the registry in `.npmrc` and replace the `file:vendor/...` versions in `package.json` with `^x.y.z`.

Docs: the GIC Forge Kit Storybook (components, data table reference, patterns).
