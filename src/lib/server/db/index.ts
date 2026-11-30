import 'server-only';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import { migrate as migratePostgres } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { env } from '../env';
import * as schema from './schema';

/**
 * One schema, two engines:
 * - DATABASE_URL=postgres://…  → a real PostgreSQL server (Neon, Supabase, RDS, local).
 * - unset                      → PGlite, PostgreSQL compiled to WebAssembly, persisted to
 *                                .data/pglite. Same SQL, same triggers, zero setup.
 * - DATABASE_URL=memory://     → PGlite in memory (tests).
 */

export type DB = PgliteDatabase<typeof schema>;
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0];
export type Executor = DB | Tx;
export { schema };

const migrationsFolder = path.join(process.cwd(), 'drizzle');

export async function connect(url = env.databaseUrl): Promise<DB> {
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    const client = postgres(url, { max: 5, prepare: false, onnotice: () => {} });
    const db = drizzlePostgres(client, { schema });
    if (process.env.AUTO_MIGRATE !== 'false') await migratePostgres(db, { migrationsFolder });
    return db as unknown as DB;
  }
  let client: PGlite;
  if (url === 'memory://') {
    client = new PGlite();
  } else {
    const dir = path.resolve(env.pgliteDir);
    mkdirSync(path.dirname(dir), { recursive: true });
    client = new PGlite(dir);
  }
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder });
  return db;
}

const g = globalThis as unknown as { __upasthitiDb?: Promise<DB> };

/** Process-wide connection, created once and reused across hot reloads in development. */
export function getDb(): Promise<DB> {
  if (!g.__upasthitiDb) {
    g.__upasthitiDb = (async () => {
      const db = await connect();
      if (env.demoMode) {
        const { seedIfEmpty } = await import('../services/seed');
        await seedIfEmpty(db);
      }
      return db;
    })().catch((err) => {
      g.__upasthitiDb = undefined;
      throw err;
    });
  }
  return g.__upasthitiDb;
}
