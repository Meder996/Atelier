// Turns any error body into a sentence a customer can read. A failed server or
// proxy can send an object (for example { error: { message } }), and showing
// that object directly gives the useless text "[object Object]".
export function errorMessage(body: unknown, fallback: string): string {
  if (typeof body === 'string' && body.trim()) return body
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>
    if (typeof record.error === 'string' && record.error.trim()) return record.error
    if (record.error && typeof record.error === 'object') {
      const nested = record.error as Record<string, unknown>
      if (typeof nested.message === 'string' && nested.message.trim()) return nested.message
    }
    if (typeof record.message === 'string' && record.message.trim()) return record.message
  }
  return fallback
}
