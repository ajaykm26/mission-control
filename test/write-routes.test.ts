import test from 'node:test'
import assert from 'node:assert/strict'
import { POST as saveDoc } from '@/app/api/save-doc/route'
import { POST as newNote } from '@/app/api/new-note/route'
import { createSessionToken } from '@/lib/write-security'

const secret = 'test-auth-secret-that-is-long-enough'

function request(body: unknown, signedIn = false): Request {
  const headers = new Headers({ 'content-type': 'application/json' })
  if (signedIn) {
    headers.set('cookie', `mission_control_session=${encodeURIComponent(createSessionToken(secret) || '')}`)
  }
  return new Request('http://localhost/api/write', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

test('write routes reject unauthenticated requests', async () => {
  const previous = process.env.MISSION_CONTROL_AUTH_SECRET
  process.env.MISSION_CONTROL_AUTH_SECRET = secret
  try {
    assert.equal((await saveDoc(request({ path: 'daily/today.md', content: 'x' }))).status, 401)
    assert.equal((await newNote(request({ kind: 'daily' }))).status, 401)
  } finally {
    if (previous === undefined) delete process.env.MISSION_CONTROL_AUTH_SECRET
    else process.env.MISSION_CONTROL_AUTH_SECRET = previous
  }
})

test('signed save requests still enforce the Markdown path boundary', async () => {
  const previous = process.env.MISSION_CONTROL_AUTH_SECRET
  process.env.MISSION_CONTROL_AUTH_SECRET = secret
  try {
    const response = await saveDoc(request({ path: '../outside.md', content: 'x' }, true))
    assert.equal(response.status, 400)
  } finally {
    if (previous === undefined) delete process.env.MISSION_CONTROL_AUTH_SECRET
    else process.env.MISSION_CONTROL_AUTH_SECRET = previous
  }
})
