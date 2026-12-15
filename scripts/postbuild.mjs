// Copies the shop photos into the built site and strips files the Sites
// uploader refuses (hidden files and source maps), so `deploy.json` can point
// straight at dist/.
import { cpSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../', import.meta.url).pathname
const dist = join(root, 'dist')

// Vite writes the front end to dist/client; the Worker bundle goes to dist/store.
if (existsSync(join(dist, 'client'))) {
  cpSync(join(root, 'photos'), join(dist, 'client', 'photos'), { recursive: true })
}

function clean(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (name.startsWith('.') || name.endsWith('.map')) {
      rmSync(path, { recursive: true, force: true })
      continue
    }
    if (statSync(path).isDirectory()) clean(path)
  }
}

clean(dist)
