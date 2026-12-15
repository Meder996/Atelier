// Node entry point for Render. It runs the same Hono app as the Cloudflare
// Worker. Data goes to Turso when TURSO_DATABASE_URL is set (the free Render
// setup, because a free Render service has no disk); otherwise it uses a local
// SQLite file and uploads folder for development.
import { serve } from '@hono/node-server'
import { createClient } from '@libsql/client'
import { join } from 'node:path'

import { handlerFor, type Env } from './index'
import { createAssets } from './node/assets'
import { createDatabase } from './node/sqlite'
import { createFiles } from './node/storage'
import { createTursoDatabase, createTursoFiles } from './node/turso'

const port = Number(process.env.PORT ?? 3000)
const dataDir = process.env.DATA_DIR ?? join(process.cwd(), '.data')
const origin = process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`
const tursoUrl = process.env.TURSO_DATABASE_URL

let DB: D1Database
let FILES: R2Bucket
if (tursoUrl) {
  const client = createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN })
  DB = createTursoDatabase(client)
  FILES = createTursoFiles(client)
  console.log('Storage: Turso database (persistent)')
} else {
  DB = createDatabase(join(dataDir, 'atelier.sqlite'))
  FILES = createFiles(join(dataDir, 'uploads'))
  console.log(`Storage: local files in ${dataDir} (not persistent on Render free)`)
}

const env: Env = {
  ASSETS: createAssets(join(process.cwd(), 'dist', 'client')),
  DB,
  FILES,
  FREEBUFF_CLIENT_ID: process.env.FREEBUFF_CLIENT_ID ?? '',
  FREEBUFF_ISSUER: process.env.FREEBUFF_ISSUER,
  APP_ORIGIN: origin,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
}

const handler = handlerFor(env)

serve({ fetch: handler, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`Atelier is listening on http://0.0.0.0:${info.port} (origin ${origin})`)
})
