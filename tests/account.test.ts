import { expect, test } from 'bun:test'
import { createClient } from '@libsql/client'
import { handlerFor, type Env } from '../backend/src/index'
import { createTursoDatabase } from '../backend/src/node/turso'

test('password sessions survive a reload and are revoked on logout', async () => {
  const client = createClient({ url: 'file::memory:' })
  const origin = 'https://shop.example'
  const handle = handlerFor({ DB: createTursoDatabase(client), APP_ORIGIN: origin, FREEBUFF_CLIENT_ID: '' } as Env)
  const credentials = { email: 'test@example.com', password: 'test-password' }
  const post = (route: string, body = credentials, cookie = '', source = origin) =>
    handle(new Request(origin + '/api/auth/' + route, {
      method: 'POST',
      headers: { origin: source, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }))
  const me = (cookie: string) => handle(new Request(origin + '/api/me', { headers: { cookie } }))
  try {
    expect(await (await me('')).json()).toMatchObject({ freebuffEnabled: false })
    expect((await post('register', credentials, '', 'https://other.example')).status).toBe(403)
    const registration = await post('register')
    expect(registration.status).toBe(201)
    const header = registration.headers.get('set-cookie')!
    expect(header).toContain('HttpOnly')
    expect(header).toContain('Secure')
    const cookie = header.split(';')[0]
    expect(await (await me(cookie)).json()).toMatchObject({ provider: 'password', user: { email: credentials.email } })
    expect((await post('register')).status).toBe(409)
    expect((await post('logout', credentials, cookie)).status).toBe(200)
    expect((await me(cookie)).status).toBe(401)
    expect((await post('login', { ...credentials, password: 'incorrect' })).status).toBe(401)
    expect((await post('login')).status).toBe(200)
  } finally {
    client.close()
  }
})
