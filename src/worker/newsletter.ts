// The mailing list lives in Prisma Postgres, reached over TCP with pg. This is
// server-only code: the Worker calls it, the browser never imports it.
import { Pool } from 'pg'

// One Pool per Worker isolate (one per node process when bun or Node runs it).
let pool: Pool | undefined

function database(): Pool {
  if (pool) return pool
  // Node does not read .env by itself; Vite and Wrangler have already loaded
  // their own env files, so the call is allowed to fail.
  try {
    process.loadEnvFile?.()
  } catch {
    // No env file next to the process, or a runtime without loadEnvFile.
  }
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not set.')
  // A Worker cannot reuse a socket opened during an earlier request, so every
  // connection serves one query and is then closed.
  pool = new Pool({ connectionString, max: 3, maxUses: 1 })
  return pool
}

export async function saveSubscriber(email: string): Promise<void> {
  await database().query(
    `INSERT INTO newsletter_subscribers (email) VALUES ($1)
     ON CONFLICT (email) DO NOTHING`,
    [email.toLowerCase()],
  )
}

export async function countSubscribers(): Promise<number> {
  const { rows } = await database().query<{ count: number }>('SELECT count(*)::int AS count FROM newsletter_subscribers')
  return rows[0]?.count ?? 0
}
