import test from 'node:test'
import assert from 'node:assert/strict'
import { github, GitHubClientError } from '@/lib/github'

const originalFetch = globalThis.fetch
const originalEnv = {
  owner: process.env.GITHUB_OWNER,
  repo: process.env.GITHUB_REPO,
  token: process.env.GITHUB_TOKEN,
}

function restore() {
  globalThis.fetch = originalFetch
  for (const [key, value] of Object.entries({
    GITHUB_OWNER: originalEnv.owner,
    GITHUB_REPO: originalEnv.repo,
    GITHUB_TOKEN: originalEnv.token,
  })) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
}

test('GitHub client uses configured repository and authentication', async () => {
  process.env.GITHUB_OWNER = 'example-owner'
  process.env.GITHUB_REPO = 'example-repo'
  process.env.GITHUB_TOKEN = 'test-token'
  let seenUrl = ''
  let seenAuth = ''
  globalThis.fetch = async (input, init) => {
    seenUrl = String(input)
    seenAuth = new Headers(init?.headers).get('authorization') || ''
    return Response.json({ type: 'file', name: 'note.md', path: 'folder/note.md', content: 'bm90ZQ==' })
  }

  try {
    const file = await github.getFile('folder/note.md')
    assert.equal(file.path, 'folder/note.md')
    assert.equal(seenUrl, 'https://api.github.com/repos/example-owner/example-repo/contents/folder/note.md')
    assert.equal(seenAuth, 'Bearer test-token')
  } finally {
    restore()
  }
})

test('GitHub client classifies not found and rate limit responses', async () => {
  process.env.GITHUB_TOKEN = 'test-token'
  let mode: 'not-found' | 'rate-limit' = 'not-found'
  globalThis.fetch = async () => mode === 'not-found'
    ? new Response('{}', { status: 404 })
    : new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0' } })

  try {
    await assert.rejects(() => github.getFile('missing.md'), (error: unknown) => {
      assert.ok(error instanceof GitHubClientError)
      assert.equal(error.kind, 'not_found')
      assert.equal(error.status, 404)
      return true
    })
    mode = 'rate-limit'
    await assert.rejects(() => github.getFile('limited.md'), (error: unknown) => {
      assert.ok(error instanceof GitHubClientError)
      assert.equal(error.kind, 'rate_limited')
      return true
    })
  } finally {
    restore()
  }
})

test('GitHub writes fail clearly when a token is not configured', async () => {
  delete process.env.GITHUB_TOKEN
  try {
    await assert.rejects(() => github.putFile('daily/today.md', 'note', 'Create note'), (error: unknown) => {
      assert.ok(error instanceof GitHubClientError)
      assert.equal(error.kind, 'configuration')
      return true
    })
  } finally {
    restore()
  }
})
