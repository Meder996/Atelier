// Serves the built shop from disk for the Node (Render) server. It answers the
// same requests as the Cloudflare `ASSETS` binding: real files first, then
// index.html for page routes so the client router can take over.
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

export function createAssets(root: string): Fetcher {
  return {
    async fetch(request: Request): Promise<Response> {
      const pathname = decodeURIComponent(new URL(request.url).pathname)
      const relative = normalize(pathname).replace(/^([/\\])+/, '')
      if (relative.startsWith('..') || relative.includes(`..${sep}`)) return new Response('Not found', { status: 404 })

      let file = join(root, relative)
      if (!(await isFile(file))) {
        // A missing file with an extension is a real 404; a page route gets the app.
        if (extname(pathname)) return new Response('Not found', { status: 404 })
        file = join(root, 'index.html')
      }
      if (!(await isFile(file))) return new Response('Not found', { status: 404 })

      const bytes = await readFile(file)
      const type = types[extname(file).toLowerCase()] ?? 'application/octet-stream'
      return new Response(bytes, {
        headers: {
          'Content-Type': type,
          'Cache-Control': file.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    },
  } as unknown as Fetcher
}
