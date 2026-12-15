import { expect, test } from 'bun:test'
import { imageType } from '../backend/src/files'
import { hashPassword, hashToken, newSessionToken, verifyPassword } from '../backend/src/password'
import { app } from '../backend/src/index'

const routes = ['/api/orders', '/api/newsletter', '/api/contact', '/api/auth/register', '/api/auth/login']

test('malformed public form input is rejected with JSON rather than a server error', async () => {
  for (const route of routes) {
    for (const body of ['null', '[]', '{}', '{', '{"email": {}}']) {
      const response = await app.request(`https://example.test${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      expect(response.status).toBeGreaterThanOrEqual(400)
      expect(response.status).toBeLessThan(500)
      expect((await response.json()).error).toBeString()
    }
  }
})

test('customer photos need a signed-in session', async () => {
  for (const method of ['GET', 'POST', 'DELETE']) {
    const response = await app.request('https://example.test/api/me/avatar', { method })
    expect(response.status).toBe(401)
    expect((await response.json()).error).toBeString()
  }
})

test('an upload is judged by its bytes, not its file name', () => {
  expect(imageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.type).toBe('image/jpeg')
  expect(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.type).toBe('image/png')
  expect(imageType(new TextEncoder().encode('RIFF0000WEBP'))?.type).toBe('image/webp')
  expect(imageType(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe(null)
  expect(imageType(new TextEncoder().encode('GIF89a'))).toBe(null)
})

test('oversized requests and unknown API routes never fall through to HTML', async () => {
  const oversized = await app.request(`https://example.test${routes[0]}`, {
    method: 'POST',
    body: 'x'.repeat(20_000),
  })
  expect(oversized.status).toBe(413)
  const missing = await app.request('https://example.test/api/missing')
  expect(missing.status).toBe(404)
  expect((await missing.json()).error).toBeString()
})

test('passwords are salted, hashed and checked without storing the password', async () => {
  const first = await hashPassword('correct horse battery')
  const second = await hashPassword('correct horse battery')
  expect(first).not.toBe(second)
  expect(first).not.toInclude('correct horse battery')
  expect(await verifyPassword('correct horse battery', first)).toBe(true)
  expect(await verifyPassword('wrong password', first)).toBe(false)
  expect(await verifyPassword('correct horse battery', 'plain-text')).toBe(false)
})

test('session tokens are random and stored only as a hash', async () => {
  const first = newSessionToken()
  const second = newSessionToken()
  expect(first).not.toBe(second)
  expect(first.length).toBeGreaterThanOrEqual(40)
  const hashed = await hashToken(first)
  expect(hashed).not.toBe(first)
  expect(hashed).toMatch(/^[0-9a-f]{64}$/)
})
