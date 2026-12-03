import { createDb, type Database } from "@focuse/db";

const globalForDb = globalThis as unknown as { focuseDb?: Database };

function init(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return createDb(url).db;
}

/** One connection pool per server process (survives hot reload in development). */
export const db: Database = globalForDb.focuseDb ?? (globalForDb.focuseDb = init());
