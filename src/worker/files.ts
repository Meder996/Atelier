// Customer photos live in the FILES R2 bucket. Each key starts with a hash of
// the signed-in customer's `sub`, so one account can never read, replace or
// list another account's uploads.

export const MAX_AVATAR_BYTES = 4 * 1024 * 1024

type ImageType = { type: string; ext: string }

const codes = (text: string) => Array.from(text, (char) => char.charCodeAt(0))

function matches(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  return signature.every((byte, index) => bytes[offset + index] === byte)
}

// The declared content type is ignored: the bytes decide. A file that only
// claims to be an image is rejected.
export function imageType(bytes: Uint8Array): ImageType | null {
  if (matches(bytes, [0xff, 0xd8, 0xff])) return { type: 'image/jpeg', ext: 'jpg' }
  if (matches(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { type: 'image/png', ext: 'png' }
  if (matches(bytes, codes('RIFF')) && matches(bytes, codes('WEBP'), 8)) return { type: 'image/webp', ext: 'webp' }
  return null
}

// A stable, URL-safe folder per customer, derived from the session's sub.
export async function avatarPrefix(userId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId))
  const hex = Array.from(new Uint8Array(digest).slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `avatars/${hex}`
}
