// ============================================================
// Database Migration Runner
// ============================================================
// Usage: npm run migrate

import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';

async function migrate() {
  // Create pool AFTER dotenv has loaded (avoids hoisting issue with db.ts import)
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  const migrationsDir = path.join(__dirname, '..', 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  console.log(`📦 Running ${files.length} migration(s)...\n`);

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    console.log(`  ▸ ${file}`);
    try {
      await pool.query(sql);
      console.log(`    ✅ Success`);
    } catch (err: any) {
      console.error(`    ❌ Failed: ${err.message}`);
      console.error(`    Code: ${err.code} | Detail: ${err.detail}`);
      await pool.end();
      process.exit(1);
    }
  }

  console.log('\n✅ All migrations complete.');
  await pool.end();
}

migrate();
