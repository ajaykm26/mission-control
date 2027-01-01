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

function todayISODate(tzOffsetMinutes = -300) {
  // Default tzOffsetMinutes = -300 → America/New_York standard time (UTC-5)
  const now = new Date()
  const local = new Date(now.getTime() + tzOffsetMinutes * 60_000)
  return local.toISOString().slice(0, 10)
}

export async function POST(request: Request) {
  try {
    const auth = authenticateRequest(request)
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status })

    const body = await request.json().catch(() => ({})) as {
      kind?: 'daily' | 'research'
      title?: string
      slugSuffix?: string
    }

    const kind = body.kind === 'research' ? 'research' : 'daily'
    const today = todayISODate()

    let path: string
    let title: string
    let frontmatterCategory: string

    if (kind === 'daily') {
      path = `daily/${today}.md`
      title = body.title || `Daily Journal — ${today}`
      frontmatterCategory = 'daily'
    } else {
      const suffix = body.slugSuffix?.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'topic'
      path = `research/${today}-${suffix}.md`
      title = body.title || `Research — ${today}`
      frontmatterCategory = 'research'
    }

    const pathError = validateBrainMarkdownPath(path)
    if (pathError) return NextResponse.json({ error: pathError }, { status: 400 })

    // Check if file already exists. Only a typed 404 means it is safe to create it.
    try {
      await github.getFile(path)
      return NextResponse.json({ ok: true, path })
    } catch (error) {
      if (!isGitHubClientError(error) || error.kind !== 'not_found') throw error
    }

    const stub = `---\ntitle: "${title}"\ndate: "${today}"\ncategory: "${frontmatterCategory}"\ntags: []\n---\n\n# ${title}\n\n`;

    await github.putFile(path, stub, `Create ${kind} note ${path} from Mission Control`)

    return NextResponse.json({ ok: true, path })
  } catch (error) {
    console.error('new-note error', error)
    return NextResponse.json({ error: isGitHubClientError(error) ? error.message : 'Unexpected error creating note' }, { status: githubStatus(error) })
  }
}
