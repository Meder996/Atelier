// File storage for the Node (Render) server. It behaves like the R2 binding
// the shop uses: put, get and delete by key. Files and their content type are
// kept under DATA_DIR, which should be a Render persistent disk.
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { dirname, join, normalize, sep } from 'node:path'

export function createFiles(root: string): R2Bucket {
  function pathFor(key: string): string {
    const clean = normalize(key).replace(/^([/\\])+/, '')
    if (!clean || clean.startsWith('..') || clean.includes(`..${sep}`)) throw new Error('Invalid file key.')
    return join(root, clean)
  }

  return {
    async put(key: string, value: ArrayBuffer | ArrayBufferView, options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }) {
      const path = pathFor(key)
      await mkdir(dirname(path), { recursive: true })
      const bytes = value instanceof ArrayBuffer ? new Uint8Array(value) : new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
      await writeFile(path, bytes)
      await writeFile(`${path}.meta.json`, JSON.stringify(options?.httpMetadata ?? {}))
      return null
    },
    async get(key: string) {
      const path = pathFor(key)
      try {
        const bytes = await readFile(path)
        const meta = await readFile(`${path}.meta.json`, 'utf8')
          .then((text) => JSON.parse(text) as { contentType?: string; cacheControl?: string })
          .catch(() => ({}))
        return {
          body: new Response(bytes).body,
          httpMetadata: meta,
        }
      } catch {
        return null
      }
    },
    async delete(key: string) {
      const path = pathFor(key)
      await unlink(path).catch(() => undefined)
      await unlink(`${path}.meta.json`).catch(() => undefined)
    },
  } as unknown as R2Bucket
}
