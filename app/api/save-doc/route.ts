import { NextResponse } from 'next/server'
import { authenticateRequest, validateBrainMarkdownPath } from '@/lib/write-security'
import { github, isGitHubClientError } from '@/lib/github'

function githubStatus(error: unknown): number {
  if (!isGitHubClientError(error)) return 500
  if (error.kind === 'configuration') return 500
  if (error.kind === 'not_found') return 404
  if (error.kind === 'bad_request') return 400
  return 502
}

export async function POST(request: Request) {
  try {
    const auth = authenticateRequest(request)
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status })

    const body = await request.json()
    const { path, content, message } = body as {
      path?: string
      content?: string
      message?: string
    }

    if (!path || typeof path !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid path' }, { status: 400 })
    }
    const pathError = validateBrainMarkdownPath(path)
    if (pathError) return NextResponse.json({ error: pathError }, { status: 400 })
    if (typeof content !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid content' }, { status: 400 })
    }

    const commitMessage = message && typeof message === 'string' && message.trim().length > 0
      ? message.trim()
      : `Update ${path} from Mission Control`

    const file = await github.getFile(path, 'no-store')
    if (!file.sha) {
      return NextResponse.json({ error: 'File SHA not found in GitHub response' }, { status: 502 })
    }

    await github.putFile(path, content, commitMessage, file.sha)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('save-doc error', error)
    return NextResponse.json({ error: isGitHubClientError(error) ? error.message : 'Unexpected error saving document' }, { status: githubStatus(error) })
  }
}
