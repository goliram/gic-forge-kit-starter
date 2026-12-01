// Builds the Express app. Kept separate from server.mjs so it can be tested without opening a port.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import { createProxyMiddleware } from 'http-proxy-middleware';

const HASHED = /[-.][0-9a-z]{8,}\.(?:js|css|mjs|woff2?|ttf|svg|png|jpe?g|webp|avif)$/i;

/** APP_API_BASE_URL=… → { apiBaseUrl: '…' }. Values that look like JSON (true, 12, [..]) are parsed. */
export function runtimeConfigFromEnv(env = process.env) {
  const out = {};
  for (const [key, raw] of Object.entries(env)) {
    if (!key.startsWith('APP_') || raw === undefined) continue;
    const name = key
      .slice(4)
      .toLowerCase()
      .replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
    let value = raw;
    if (/^(true|false|null|-?\d+(\.\d+)?|\[.*\]|\{.*\})$/s.test(raw.trim())) {
      try {
        value = JSON.parse(raw);
      } catch {
        /* keep string */
      }
    }
    out[name] = value;
  }
  return out;
}

/** Normalises "/", "/app", "app/" → "/" or "/app/". */
export function normaliseBasePath(path = '/') {
  const trimmed = `/${path}`.replace(/\/+/g, '/').replace(/\/$/, '');
  return `${trimmed}/`;
}

export function createApp(options = {}) {
  const env = options.env ?? process.env;
  const distDir = resolve(options.distDir ?? env.DIST_DIR ?? join(import.meta.dirname, '..', 'dist', 'app', 'browser'));
  const basePath = normaliseBasePath(options.basePath ?? env.BASE_PATH ?? '/');
  const pkg = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'));
  const indexFile = join(distDir, 'index.html');
  if (!existsSync(indexFile)) throw new Error(`index.html not found in ${distDir}. Run "npm run build" first or set DIST_DIR.`);

  // Rewrite <base href> once so one build works under any path.
  const indexHtml = readFileSync(indexFile, 'utf8').replace(/<base href="[^"]*"\s*\/?>/i, `<base href="${basePath}">`);
  // Allow our own inline scripts (theme pre-paint) by hash instead of 'unsafe-inline'.
  const scriptHashes = [...indexHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(
    (m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`,
  );
  const connectSrc = ["'self'", ...(env.CSP_CONNECT_SRC ?? '').split(/[\s,]+/).filter(Boolean)];
  const config = { name: pkg.name, version: pkg.version, envName: env.APP_ENV_NAME ?? env.NODE_ENV ?? 'development', ...runtimeConfigFromEnv(env) };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true); // TLS and client IPs come from the load balancer

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'script-src': ["'self'", ...scriptHashes],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'blob:'],
          'font-src': ["'self'", 'data:'],
          'connect-src': connectSrc,
          'frame-ancestors': ["'none'"],
          'upgrade-insecure-requests': null,
        },
      },
      hsts: false, // handled by the load balancer
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(compression());

  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ status: 'ok', name: pkg.name, version: pkg.version, uptime: Math.round(process.uptime()) });
  });

  router.get('/config.json', (_req, res) => {
    res.set('Cache-Control', 'no-cache').json(config);
  });

  if (env.API_PROXY_TARGET) {
    const path = env.API_PROXY_PATH ?? '/api';
    router.use(path, createProxyMiddleware({ target: env.API_PROXY_TARGET, changeOrigin: true, xfwd: true, pathRewrite: (p) => `${path}${p}` }));
  }

  router.use(
    express.static(distDir, {
      index: false,
      setHeaders: (res, file) => {
        res.setHeader('Cache-Control', HASHED.test(file) || file.includes(`${join('assets', 'gfk-icons')}`) ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    }),
  );

  // SPA fallback: HTML navigations get index.html; missing files with an extension get 404.
  router.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (/\.[a-z0-9]+$/i.test(req.path) || !req.accepts('html')) return res.status(404).type('text/plain').send('Not found');
    res.set('Cache-Control', 'no-cache').type('html').send(indexHtml);
  });

  app.use(basePath, router);
  if (basePath !== '/') app.get('/', (_req, res) => res.redirect(basePath));
  return app;
}
