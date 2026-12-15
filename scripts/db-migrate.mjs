// Applies every SQL file in db/migrations/ in name order. The statements are
// idempotent, so running it twice is safe. Pass the env file that holds
// DATABASE_URL:
//   node --env-file=.env.local scripts/db-migrate.mjs
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Pool } from 'pg'

const dir = fileURLToPath(new URL('../db/migrations', import.meta.url))
const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set. Run with --env-file=<env file>.')
  process.exit(1)
}

const files = readdirSync(dir)
  .filter((name) => name.endsWith('.sql'))
  .sort()

const pool = new Pool({ connectionString: url, max: 1 })
try {
  for (const file of files) {
    await pool.query(readFileSync(`${dir}/${file}`, 'utf8'))
    console.log(`applied ${file}`)
  }
} finally {
  await pool.end()
}
