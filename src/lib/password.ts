import { base64ToBytes, bytesToBase64, randomToken } from './ids'

/**
 * Password hashing — PBKDF2-HMAC-SHA256 via Web Crypto (available in Workers).
 *
 * Iteration count is a deliberate trade-off: Cloudflare Workers free tier allows
 * ~10 ms CPU per request. A benchmark in this repo's sandbox measured roughly
 * 8 ms per derive at 50,000 iterations, so 50,000 is used for sign-in to stay
 * inside the free-tier budget. This is weaker than the OWASP recommendation for
 * high-value accounts and should be revisited when moving to a paid plan or an
 * external auth provider (see docs/SECURITY.md).
 */
export const PBKDF2_ITERATIONS = 50_000

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    key,
    256,
  )
  return new Uint8Array(bits)
}

/** Constant-time-ish comparison for equal-length byte arrays. */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= (a[i] as number) ^ (b[i] as number)
  return diff === 0
}

export interface PasswordRecord {
  password_hash: string
  password_salt: string
  password_iterations: number
}

export async function hashPassword(password: string): Promise<PasswordRecord> {
  const salt = base64ToBytes(randomToken(16))
  const hash = await derive(password, salt, PBKDF2_ITERATIONS)
  return {
    password_hash: bytesToBase64(hash),
    password_salt: bytesToBase64(salt),
    password_iterations: PBKDF2_ITERATIONS,
  }
}

export async function verifyPassword(password: string, record: PasswordRecord): Promise<boolean> {
  const salt = base64ToBytes(record.password_salt)
  const expected = base64ToBytes(record.password_hash)
  const actual = await derive(password, salt, record.password_iterations)
  return timingSafeEqual(actual, expected)
}

/** Password policy: length-first (NIST-style), at least 10 chars, max 200. */
export function passwordProblem(password: string): string | null {
  if (typeof password !== 'string') return 'Password is required.'
  if (password.length < 10) return 'Password must be at least 10 characters.'
  if (password.length > 200) return 'Password must be at most 200 characters.'
  if (password.trim().length === 0) return 'Password cannot be only spaces.'
  return null
}
