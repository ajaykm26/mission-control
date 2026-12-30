import { NextResponse } from 'next/server'

const GITHUB_OWNER = process.env.GITHUB_OWNER || 'ajaykm26'
const GITHUB_REPO = process.env.GITHUB_REPO || 'brain'
const GITHUB_API = 'https://api.github.com'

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
    const response = await fetch(`${GITHUB_API}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${path}`, {
      method: 'PUT',
      headers: { Accept: 'application/vnd.github.v3+json', Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: `Record activity: ${body.title}`, content: Buffer.from(content).toString('base64') }),
    })
    if (!response.ok) return NextResponse.json({ error: 'GitHub rejected the activity record', status: response.status }, { status: 502 })
    return NextResponse.json({ ok: true, path })
  } catch (error) {
    console.error('activity ingest error', error)
    return NextResponse.json({ error: 'Could not record activity' }, { status: 500 })
  }
}
