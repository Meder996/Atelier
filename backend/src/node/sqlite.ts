// A small D1-compatible database for the Node (Render) server, backed by
// SQLite. The shop's queries use prepare().bind().first()/run() and batch(),
// so this file implements just those methods.
import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

interface Statement {
  sql: string
  args: unknown[]
  bind: (...values: unknown[]) => Statement
  exec: () => { changes: number }
  first: <T>() => Promise<T | null>
  run: () => Promise<{ success: true; meta: { changes: number } }>
  all: <T>() => Promise<{ results: T[]; success: true }>
}

export function createDatabase(file: string): D1Database {
  mkdirSync(dirname(file), { recursive: true })
  const db = new Database(file)
  db.pragma('journal_mode = WAL')
  db.pragma('busy_timeout = 5000')

  function prepare(sql: string): Statement {
    const statement: Statement = {
      sql,
      args: [],
      bind(...values) {
        // D1 accepts undefined; SQLite does not, so store it as NULL.
        statement.args = values.map((value) => (value === undefined ? null : value))
        return statement
      },
      exec() {
        const info = db.prepare(sql).run(...statement.args)
        return { changes: info.changes }
      },
      async first<T>() {
        return (db.prepare(sql).get(...statement.args) as T | undefined) ?? null
      },
      async run() {
        const info = statement.exec()
        return { success: true, meta: { changes: info.changes } }
      },
      async all<T>() {
        return { results: db.prepare(sql).all(...statement.args) as T[], success: true }
      },
    }
    return statement
  }

  return {
    prepare,
    async batch(statements: Statement[]) {
      const runAll = db.transaction((items: Statement[]) => items.map((item) => item.exec()))
      runAll(statements)
      return statements.map(() => ({ success: true }))
    },
  } as unknown as D1Database
}
