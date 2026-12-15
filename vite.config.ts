import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const photosDir = fileURLToPath(new URL('./photos', import.meta.url))
const photoTypes: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
}

// The shop photos live in /photos at the repo root. During development this
// serves them at /photos/...; `scripts/postbuild.mjs` copies them into the
// built site so production serves the same URLs.
function photosInDev(): Plugin {
  return {
    name: 'atelier-photos',
    configureServer(server) {
      server.middlewares.use('/photos', (req, res, next) => {
        const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/')
        const file = normalize(join(photosDir, urlPath))
        if (!file.startsWith(photosDir + sep) || !existsSync(file) || !statSync(file).isFile()) return next()
        res.setHeader('Content-Type', photoTypes[extname(file).toLowerCase()] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'public, max-age=3600')
        res.end(readFileSync(file))
      })
    },
  }
}

export default defineConfig({
  root: 'frontend',
  publicDir: 'public',
  plugins: [react(), tailwindcss(), photosInDev(), cloudflare({ configPath: '../wrangler.jsonc' })],
  server: { port: 5173, strictPort: false },
  build: { outDir: '../dist', emptyOutDir: false },
})
