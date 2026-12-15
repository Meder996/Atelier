// Vercel serverless entry point. Vercel serves the built website from
// dist/client and sends /api/* and /auth/freebuff/* here. Data lives in Turso,
// because Vercel functions have no persistent disk.
import { createClient } from '@libsql/client'

import { handlerFor, type Env } from '../backend/src/index'
import { createTursoDatabase, createTursoFiles } from '../backend/src/node/turso'

let handler: ((request: Request) => Promise<Response>) | undefined

function setupError(message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 503,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}

// Built on the first request, not at import time, so a missing setting gives a
// clear JSON message instead of a crashed function and "[object Object]".
function getHandler(): (request: Request) => Promise<Response> {
  if (handler) return handler

  const url = process.env.TURSO_DATABASE_URL
  if (!url) {
    handler = async () =>
      setupError('The shop database is not set up. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel → Settings → Environment Variables, then redeploy.')
    return handler
  }

  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
  const origin =
    process.env.APP_ORIGIN || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  const env: Env = {
    // Static files are served by Vercel, so the app never needs to read them.
    ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } as unknown as Fetcher,
    DB: createTursoDatabase(client),
    FILES: createTursoFiles(client),
    FREEBUFF_CLIENT_ID: process.env.FREEBUFF_CLIENT_ID ?? '',
    FREEBUFF_ISSUER: process.env.FREEBUFF_ISSUER,
    APP_ORIGIN: origin,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  }

  handler = handlerFor(env)
  return handler
}

export default function vercel(request: Request): Promise<Response> {
  return getHandler()(request)
}
