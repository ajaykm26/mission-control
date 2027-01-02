import { NextResponse } from 'next/server'
import {
  AUTH_COOKIE_NAME,
  createSessionToken,
  hasAuthConfiguration,
  isSignedIn,
} from '@/lib/write-security'
import { timingSafeEqual } from 'node:crypto'

function matchesSecret(value: unknown): boolean {
  const configured = process.env.MISSION_CONTROL_AUTH_SECRET
  if (typeof value !== 'string' || !configured || value.length !== configured.length) return false
  return timingSafeEqual(Buffer.from(value), Buffer.from(configured))
}

export async function GET(request: Request) {
  return NextResponse.json({ authenticated: hasAuthConfiguration() && isSignedIn(request) })
}

export async function POST(request: Request) {
  if (!hasAuthConfiguration()) {
    return NextResponse.json(
      { error: 'MISSION_CONTROL_AUTH_SECRET is not configured' },
      { status: 503 },
    )
  }

  const body = await request.json().catch(() => ({})) as { password?: unknown }
  if (!matchesSecret(body.password)) {
    return NextResponse.json({ error: 'Invalid sign-in credentials' }, { status: 401 })
  }

  const token = createSessionToken()
  if (!token) {
    return NextResponse.json({ error: 'Authentication is not configured' }, { status: 503 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    maxAge: 60 * 60 * 12,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  return response
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(AUTH_COOKIE_NAME, '', { expires: new Date(0), path: '/' })
  return response
}
