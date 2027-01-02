import { NextResponse } from 'next/server'
import { github, isGitHubClientError } from '@/lib/github'

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'activity'
}

export async function POST(request: Request) {
  const token = process.env.GITHUB_TOKEN
  const ingestToken = process.env.MISSION_CONTROL_INGEST_TOKEN
  if (!token || !ingestToken || request.headers.get('authorization') !== `Bearer ${ingestToken}`) {
    return NextResponse.json({ error: 'Activity ingestion is not configured or authorized' }, { status: 401 })
  }

  try {
    const body = await request.json() as {
      title?: string; summary?: string; status?: string; type?: string; project?: string; timestamp?: string
    }
    if (!body.title || !body.summary) return NextResponse.json({ error: 'title and summary are required' }, { status: 400 })

    const timestamp = body.timestamp ? new Date(body.timestamp) : new Date()
    if (Number.isNaN(timestamp.getTime())) return NextResponse.json({ error: 'timestamp must be valid ISO-8601' }, { status: 400 })
    const date = timestamp.toISOString().slice(0, 10)
    const path = `mission-control/activity/${timestamp.toISOString().replace(/[:.]/g, '-')}-${slugify(body.title)}.md`
    const content = `---\ntitle: "${body.title.replace(/"/g, '\\"')}"\ndate: "${date}"\ntimestamp: "${timestamp.toISOString()}"\ntype: "${body.type || 'general'}"\nstatus: "${body.status || 'completed'}"${body.project ? `\nproject: "${body.project.replace(/"/g, '\\"')}"` : ''}\n---\n\n${body.summary}\n`
    await github.putFile(path, content, `Record activity: ${body.title}`)
    return NextResponse.json({ ok: true, path })
  } catch (error) {
    console.error('activity ingest error', error)
    const status = isGitHubClientError(error) && error.kind === 'configuration' ? 500 : 502
    return NextResponse.json({ error: isGitHubClientError(error) ? error.message : 'Could not record activity' }, { status })
  }
}
