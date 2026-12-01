/**
 * pm2 process file. pm2 is already installed on the servers; nothing to add to package.json.
 *
 *   pm2 start ecosystem.config.cjs                      # development values (env)
 *   pm2 start ecosystem.config.cjs --env uat            # env_uat
 *   pm2 startOrReload ecosystem.config.cjs --env production --update-env
 *   pm2 save                                            # remember the process list across reboots
 *
 * Secrets never go in this file. Put them in the server's environment (or an env file outside the repo)
 * and read them in server/app.mjs.
 * Values here were set by `npm run init`; edit freely.
 */
const NAME = 'gfk-starter';
const PORT = 8080;
const BASE_PATH = '/';
const INSTANCES = 2; // or 'max'

const common = {
  PORT,
  BASE_PATH,
  // Extra origins the browser may call (fetch/XHR), space separated, e.g. 'https://api.example.com'
  CSP_CONNECT_SRC: '',
};

module.exports = {
  apps: [
    {
      name: NAME,
      cwd: __dirname,
      script: 'server/server.mjs',
      exec_mode: 'cluster',
      instances: INSTANCES,
      wait_ready: true,
      listen_timeout: 10000,
      kill_timeout: 8000,
      max_memory_restart: '300M',
      time: true,
      merge_logs: true,
      // Logs default to ~/.pm2/logs; set absolute paths here if your servers use /var/log/pm2.
      // out_file: `/var/log/pm2/${NAME}.out.log`,
      // error_file: `/var/log/pm2/${NAME}.err.log`,
      env: {
        ...common,
        NODE_ENV: 'development',
        APP_ENV_NAME: 'DEV',
        APP_API_BASE_URL: '/api',
      },
      env_uat: {
        ...common,
        NODE_ENV: 'production',
        APP_ENV_NAME: 'UAT',
        APP_API_BASE_URL: '/api',
      },
      env_production: {
        ...common,
        NODE_ENV: 'production',
        APP_ENV_NAME: 'PROD',
        APP_API_BASE_URL: '/api',
        // API_PROXY_TARGET: 'https://internal-api.example.com', // enables /api proxy (avoids CORS)
      },
    },
  ],
};
