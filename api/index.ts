// Vercel serverless entry point. Vercel serves the built website from
// dist/client and sends /api/* and /auth/freebuff/* here. Data lives in Turso,
// because Vercel functions have no persistent disk.
import { createClient } from '@libsql/client'

import { handlerFor, type Env } from '../backend/src/index'
import { createTursoDatabase, createTursoFiles } from '../backend/src/node/turso'

let handler: ((request: Request) => Promise<Response>) | undefined

const JSON_HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' }

function setupError(message: string): Response {
  return new Response(JSON.stringify({ error: message }), { status: 503, headers: JSON_HEADERS })
}

// Settings can pick up spaces, newlines or quotes when pasted into the Vercel
// dashboard. Clean them before use.
function setting(name: string): string {
  const value = process.env[name]
  if (!value) return ''
  return value.trim().replace(/^["']|["']$/g, '').trim()
}

// Built on the first request, not at import time, so a missing or wrong
// setting gives a clear JSON message instead of a crashed function.
function getHandler(): (request: Request) => Promise<Response> {
  if (handler) return handler

  const url = setting('TURSO_DATABASE_URL')
  if (!url) {
    handler = async () =>
      setupError(
        'The shop database is not set up. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel → Settings → Environment Variables, then redeploy.',
      )
    return handler
  }
  if (!/^(libsql|https?|file):\/\//.test(url) && !url.startsWith('file:')) {
    handler = async () =>
      setupError(
        'TURSO_DATABASE_URL looks wrong. Copy the URL again from the Turso dashboard; it starts with libsql://. Then redeploy.',
      )
    return handler
  }

  const client = createClient({ url, authToken: setting('TURSO_AUTH_TOKEN') || undefined })
  const origin = setting('APP_ORIGIN') || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  const env: Env = {
    // Static files are served by Vercel, so the app never needs to read them.
    ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } as unknown as Fetcher,
    DB: createTursoDatabase(client),
    FILES: createTursoFiles(client),
    FREEBUFF_CLIENT_ID: setting('FREEBUFF_CLIENT_ID'),
    FREEBUFF_ISSUER: setting('FREEBUFF_ISSUER') || undefined,
    APP_ORIGIN: origin,
    STRIPE_SECRET_KEY: setting('STRIPE_SECRET_KEY') || undefined,
    STRIPE_WEBHOOK_SECRET: setting('STRIPE_WEBHOOK_SECRET') || undefined,
  }

  handler = handlerFor(env)
  return handler
}

export default async function vercel(request: Request): Promise<Response> {
  try {
    return await getHandler()(request)
  } catch (error) {
    console.error('atelier function failed', error)
    return new Response(
      JSON.stringify({
        error:
          'The shop could not start. Check TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel → Settings → Environment Variables, then redeploy.',
      }),
      { status: 500, headers: JSON_HEADERS },
    )
  }
}
