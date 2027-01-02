import test from 'node:test'
import assert from 'node:assert/strict'
import {
  authenticateRequest,
  createSessionToken,
  isSignedIn,
  validateBrainMarkdownPath,
} from '@/lib/write-security'

const secret = 'test-auth-secret-that-is-long-enough'

test('only allowed Markdown paths pass validation', () => {
  assert.equal(validateBrainMarkdownPath('daily/2026-12-30.md'), null)
  assert.equal(validateBrainMarkdownPath('projects/nested/status.md'), null)
  assert.match(validateBrainMarkdownPath('../outside.md') || '', /relative|allowed/)
  assert.match(validateBrainMarkdownPath('projects/secret.txt') || '', /\.md/)
  assert.match(validateBrainMarkdownPath('uploads/file.md') || '', /not allowed/)
  assert.match(validateBrainMarkdownPath('daily/../projects/file.md') || '', /allowed/)
})

test('unsigned requests are rejected and signed requests are accepted', () => {
  const previous = process.env.MISSION_CONTROL_AUTH_SECRET
  process.env.MISSION_CONTROL_AUTH_SECRET = secret
  try {
    const unsigned = new Request('http://localhost/api/save-doc')
    assert.equal(isSignedIn(unsigned), false)
    assert.deepEqual(authenticateRequest(unsigned), { ok: false, status: 401, error: 'Sign-in is required' })

    const token = createSessionToken(secret)
    assert.ok(token)
    const signed = new Request('http://localhost/api/save-doc', {
      headers: { cookie: `mission_control_session=${encodeURIComponent(token)}` },
    })
    assert.equal(isSignedIn(signed), true)
    assert.deepEqual(authenticateRequest(signed), { ok: true })
  } finally {
    if (previous === undefined) delete process.env.MISSION_CONTROL_AUTH_SECRET
    else process.env.MISSION_CONTROL_AUTH_SECRET = previous
  }
})

test('missing auth configuration is a service configuration error', () => {
  const previous = process.env.MISSION_CONTROL_AUTH_SECRET
  delete process.env.MISSION_CONTROL_AUTH_SECRET
  try {
    assert.deepEqual(
      authenticateRequest(new Request('http://localhost/api/save-doc')),
      { ok: false, status: 503, error: 'MISSION_CONTROL_AUTH_SECRET is not configured' },
    )
  } finally {
    if (previous !== undefined) process.env.MISSION_CONTROL_AUTH_SECRET = previous
  }
})
