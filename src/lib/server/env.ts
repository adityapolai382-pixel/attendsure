import 'server-only';

const isProd = process.env.NODE_ENV === 'production';

export const env = {
  isProd,
  /**
   * Demo mode seeds fictional data, shows sign-in codes on screen instead of emailing them,
   * and auto-approves device changes. On by default in development, off in production
   * unless DEMO_MODE=true is set explicitly.
   */
  demoMode: process.env.DEMO_MODE ? process.env.DEMO_MODE === 'true' : !isProd,
  databaseUrl: process.env.DATABASE_URL,
  pgliteDir: process.env.PGLITE_DIR ?? '.data/pglite',
  masterKey: process.env.UPASTHITI_MASTER_KEY,
  cronSecret: process.env.CRON_SECRET,
  publicOrigin: process.env.PUBLIC_ORIGIN,
};
