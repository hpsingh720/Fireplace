// ============================================================
// Database Connection Pool
// ============================================================
// Uses lazy initialization so the pool is created only on first
// query, ensuring dotenv has already loaded by then.

import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

let pool: Pool;

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false, // Render uses self-signed certs
      },
    });

    pool.on('connect', () => {
      console.log('📦 Connected to PostgreSQL');
    });

    pool.on('error', (err) => {
      console.error('❌ PostgreSQL pool error:', err);
    });
  }
  return pool;
}

// Export a properly-typed proxy that lazily initializes the pool
const db = {
  query<R extends QueryResultRow = any>(
    text: string,
    params?: any[]
  ): Promise<QueryResult<R>> {
    return getPool().query<R>(text, params);
  },
  connect(): Promise<PoolClient> {
    return getPool().connect();
  },
  end(): Promise<void> {
    return getPool().end();
  },
};

export default db;
