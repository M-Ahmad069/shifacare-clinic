import postgres from 'postgres';

const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

// prepare:false keeps it compatible with the pooled (pgbouncer) connection string.
export const sql = globalForDb.sql ?? postgres(process.env.DATABASE_URL!, { prepare: false, max: 5, idle_timeout: 20 });
if (process.env.NODE_ENV !== 'production') globalForDb.sql = sql;
