// Free persistent storage for the Render deployment. Render's free web service
// has no disk, so the shop keeps its SQLite data and customer photos in Turso
// (a hosted SQLite database with a free plan). The adapters below expose the
// same D1 and R2 methods the rest of the backend already uses.
import type { Client, InValue } from '@libsql/client'

interface Statement {
  sql: string
  args: unknown[]
  bind: (...values: unknown[]) => Statement
  first: <T>() => Promise<T | null>
  run: () => Promise<{ success: true; meta: { changes: number } }>
  all: <T>() => Promise<{ results: T[]; success: true }>
}

export function createTursoDatabase(client: Client): D1Database {
  function prepare(sql: string): Statement {
    const statement: Statement = {
      sql,
      args: [],
      bind(...values) {
        statement.args = values.map((value) => (value === undefined ? null : value))
        return statement
      },
      async first<T>() {
        const result = await client.execute({ sql, args: statement.args as InValue[] })
        return (result.rows[0] as T | undefined) ?? null
      },
      async run() {
        const result = await client.execute({ sql, args: statement.args as InValue[] })
        return { success: true, meta: { changes: result.rowsAffected } }
      },
      async all<T>() {
        const result = await client.execute({ sql, args: statement.args as InValue[] })
        return { results: result.rows as T[], success: true }
      },
    }
    return statement
  }

  return {
    prepare,
    async batch(statements: Statement[]) {
      const results = await client.batch(
        statements.map((item) => ({ sql: item.sql, args: item.args as InValue[] })),
        'write',
      )
      return results.map((result) => ({ success: true, meta: { changes: result.rowsAffected } }))
    },
  } as unknown as D1Database
}

export function createTursoFiles(client: Client): R2Bucket {
  let ready: Promise<void> | undefined
  function ensureTable(): Promise<void> {
    ready ??= client
      .execute(
        `CREATE TABLE IF NOT EXISTS files (
          key TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          bytes BLOB NOT NULL,
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        )`,
      )
      .then(
        () => undefined,
        (error) => {
          ready = undefined
          throw error
        },
      )
    return ready
  }

  return {
    async put(key: string, value: ArrayBuffer | ArrayBufferView | string, options?: { httpMetadata?: { contentType?: string } }) {
      await ensureTable()
      let bytes: Uint8Array
      if (typeof value === 'string') bytes = new TextEncoder().encode(value)
      else if (value instanceof ArrayBuffer) bytes = new Uint8Array(value)
      else bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
      await client.execute({
        sql: `INSERT INTO files (key, type, bytes) VALUES (?, ?, ?)
              ON CONFLICT(key) DO UPDATE SET type = excluded.type, bytes = excluded.bytes,
                updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
        args: [key, options?.httpMetadata?.contentType ?? 'application/octet-stream', bytes],
      })
      return null
    },
    async get(key: string) {
      await ensureTable()
      const result = await client.execute({ sql: 'SELECT type, bytes FROM files WHERE key = ?', args: [key] })
      const row = result.rows[0]
      if (!row) return null
      const bytes = row.bytes as ArrayBuffer | Uint8Array
      return {
        body: new Response(bytes as BodyInit).body,
        httpMetadata: { contentType: String(row.type) },
      }
    },
    async delete(key: string) {
      await ensureTable()
      await client.execute({ sql: 'DELETE FROM files WHERE key = ?', args: [key] })
    },
  } as unknown as R2Bucket
}
