// Entry point used by pm2 (ecosystem.config.cjs) and `npm run serve:prod`.
import { createApp } from './app.mjs';

const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? '0.0.0.0';
const app = createApp();
const server = app.listen(port, host, () => {
  console.log(`[server] ${process.env.npm_package_name ?? 'app'} listening on http://${host}:${port}${process.env.BASE_PATH ?? '/'}`);
  process.send?.('ready'); // pm2 wait_ready
});

// Graceful shutdown so `pm2 reload` is zero-downtime.
const shutdown = (signal) => {
  console.log(`[server] ${signal} received, closing`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 8000).unref();
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('message', (msg) => msg === 'shutdown' && shutdown('shutdown'));
