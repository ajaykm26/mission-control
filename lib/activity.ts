import matter from 'gray-matter'
import { github, isGitHubClientError } from '@/lib/github'

export interface ActivityDay {
  date: string
  source: 'nightly' | 'memory' | 'report' | 'activity'
  title: string
  summary: string
  filePath: string
}

export interface ActivityResult {
  activity: ActivityDay[]
  error?: {
    kind: string
    message: string
  }
}

function defaultTitle(source: ActivityDay['source'], date: string): string {
  const prefix = source === 'nightly' ? 'Nightly' : source === 'memory' ? 'Memory' : source === 'report' ? 'Report' : 'Activity'
  return `${prefix} — ${date}`
}

function firstParagraph(content: string): string {
  const lines = content.split(/\r?\n/).map((line) => line.trim())
  const paragraph: string[] = []
  for (const line of lines) {
    if (!line) {
      if (paragraph.length > 0) break
      continue
    }
    if (!line.startsWith('#')) paragraph.push(line)
  }
  return paragraph.join(' ')
}

async function loadGithubDailyFiles(
  dir: string,
  source: ActivityDay['source'],
): Promise<ActivityDay[]> {
  const items = await github.listDirectory(dir)
  const files = items.filter((item) => item.type === 'file' && item.name.endsWith('.md'))

  const days = await Promise.all(files.map(async (file): Promise<ActivityDay | null> => {
    if (!file.download_url) return null
    const raw = await github.getDownloadText(file.download_url)
    const { data, content } = matter(raw)
    const date = (data.date as string) || file.name.replace(/\.mdx?$/, '')
    return {
      date,
      source,
      title: (data.title as string) || defaultTitle(source, date),
      summary: firstParagraph(content),
      filePath: file.path,
    }
  }))

  return days.filter((day): day is ActivityDay => day !== null)
}

export async function getRecentActivity(limit = 10): Promise<ActivityResult> {
  try {
    const [nightly, memory, reports, activity] = await Promise.all([
      loadGithubDailyFiles('nightly', 'nightly'),
      loadGithubDailyFiles('agent-memory', 'memory'),
      loadGithubDailyFiles('reports', 'report'),
      loadGithubDailyFiles('mission-control/activity', 'activity'),
    ])

    const all = [...nightly, ...memory, ...reports, ...activity]
    all.sort((a, b) => {
      if (a.date === b.date) {
        const order: Record<ActivityDay['source'], number> = { nightly: 0, memory: 1, report: 2, activity: 3 }
        return order[a.source] - order[b.source]
      }
      return a.date < b.date ? 1 : -1
    })
    return { activity: all.slice(0, limit) }
  } catch (error) {
    if (isGitHubClientError(error)) {
      return { activity: [], error: { kind: error.kind, message: error.message } }
    }
    return { activity: [], error: { kind: 'unknown', message: 'Could not load activity from GitHub' } }
  }
}
