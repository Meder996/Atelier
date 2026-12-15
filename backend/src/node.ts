// Node entry point for Render. It runs the same Hono app as the Cloudflare
// Worker, with SQLite in place of D1 and a disk folder in place of R2.
import { serve } from '@hono/node-server'
import { join } from 'node:path'

import { handlerFor, type Env } from './index'
import { createAssets } from './node/assets'
import { createDatabase } from './node/sqlite'
import { createFiles } from './node/storage'

const port = Number(process.env.PORT ?? 3000)
const dataDir = process.env.DATA_DIR ?? join(process.cwd(), '.data')
const origin = process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`

const env: Env = {
  ASSETS: createAssets(join(process.cwd(), 'dist', 'client')),
  DB: createDatabase(join(dataDir, 'atelier.sqlite')),
  FILES: createFiles(join(dataDir, 'uploads')),
  FREEBUFF_CLIENT_ID: process.env.FREEBUFF_CLIENT_ID ?? '',
  FREEBUFF_ISSUER: process.env.FREEBUFF_ISSUER,
  APP_ORIGIN: origin,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
}

const handler = handlerFor(env)

serve({ fetch: handler, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`Atelier is listening on http://0.0.0.0:${info.port} (origin ${origin})`)
  console.log(`Data folder: ${dataDir}`)
})
