import { createHmac, timingSafeEqual } from 'node:crypto'

export const AUTH_COOKIE_NAME = 'mission_control_session'

// Keep this list explicit. A write route must never be able to target an
// arbitrary path in the brain repository.
export const ALLOWED_BRAIN_FOLDERS = [
  'concepts',
  'conversations',
  'daily',
  'ideas',
  'memory',
  'mission-control',
  'projects',
  'reports',
  'research',
] as const

const SESSION_PAYLOAD = 'mission-control:signed-in:v1'

export function validateBrainMarkdownPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value !== value.trim()) {
    return 'Path must be a non-empty relative Markdown path'
  }

  if (
    value.startsWith('/') ||
    value.includes('\\') ||
    value.includes('\0') ||
    !value.endsWith('.md')
  ) {
    return 'Path must be a relative .md file'
  }

  const segments = value.split('/')
  if (
    segments.length < 2 ||
    segments.some((segment) => segment.length === 0 || segment === '.' || segment === '..')
  ) {
    return 'Path must stay inside an allowed brain folder'
  }

  if (!(ALLOWED_BRAIN_FOLDERS as readonly string[]).includes(segments[0])) {
    return `Writes are not allowed in ${segments[0] || 'that folder'}`
  }

  return null
}

function authSecret(): string | null {
  const secret = process.env.MISSION_CONTROL_AUTH_SECRET
  return secret && secret.length >= 16 ? secret : null
}

export function hasAuthConfiguration(): boolean {
  return authSecret() !== null
}

export function createSessionToken(secret = authSecret()): string | null {
  if (!secret) return null
  const signature = createHmac('sha256', secret).update(SESSION_PAYLOAD).digest('base64url')
  return `v1.${signature}`
}

function cookieValue(request: Request): string | null {
  const header = request.headers.get('cookie') || ''
  const match = header.match(new RegExp(`(?:^|;\\s*)${AUTH_COOKIE_NAME}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

export function isSignedIn(request: Request): boolean {
  const expected = createSessionToken()
  const actual = cookieValue(request)
  if (!expected || !actual || expected.length !== actual.length) return false

  return timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
}

export type AuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 503; error: string }

export function authenticateRequest(request: Request): AuthResult {
  if (!hasAuthConfiguration()) {
    return { ok: false, status: 503, error: 'MISSION_CONTROL_AUTH_SECRET is not configured' }
  }
  if (!isSignedIn(request)) {
    return { ok: false, status: 401, error: 'Sign-in is required' }
  }
  return { ok: true }
}
