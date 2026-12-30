import matter from 'gray-matter'

const GITHUB_OWNER = process.env.GITHUB_OWNER || 'ajaykm26'
const GITHUB_REPO = process.env.GITHUB_REPO || 'brain'
const GITHUB_TOKEN = process.env.GITHUB_TOKEN
const GITHUB_API = 'https://api.github.com'

export type ProjectStatus = 'planned' | 'active' | 'blocked' | 'done' | 'archived' | string

export interface Idea {
  slug: string
  title: string
  problem?: string
  proposal?: string
  status?: string
  date?: string
  domain?: string
  complexity?: string
  path: string
}

export interface Project {
  slug: string
  title: string
  status?: ProjectStatus
  description?: string
  owner?: string
  progress?: number
  completed?: string[]
  remaining?: string[]
  blockers?: string[]
  path: string
}

async function githubFetch(pathname: string) {
  const headers: Record<string, string> = { Accept: 'application/vnd.github.v3+json' }
  if (GITHUB_TOKEN) headers.Authorization = `Bearer ${GITHUB_TOKEN}`
  const res = await fetch(`${GITHUB_API}${pathname}`, { headers, next: { revalidate: 60 } })
  if (!res.ok) throw new Error(`GitHub API error: ${res.status} ${pathname}`)
  return res.json()
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function asList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((v) => v.trim()).filter(Boolean)
  if (typeof value === 'string') return value.split(/\r?\n|,/).map((v) => v.trim()).filter(Boolean)
  return []
}

function asProgress(value: unknown): number | undefined {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return undefined
  return Math.max(0, Math.min(100, number))
}

async function loadDirectory(dir: string) {
  const items = (await githubFetch(`/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${dir}`)) as any[]
  return items.filter((item) => item.type === 'file' && item.name.endsWith('.md'))
}

export async function getIdeas(): Promise<{ ideas: Idea[]; error?: string }> {
  try {
    const files = await loadDirectory('ideas')
    const ideas: Idea[] = []
    for (const file of files) {
      const raw = await (await fetch(file.download_url)).text()
      const { data, content } = matter(raw)
      ideas.push({
        slug: file.name.replace(/\.md$/, ''),
        title: asString(data.title) || file.name.replace(/\.md$/, ''),
        problem: asString(data.problem),
        proposal: asString(data.proposal) || content.trim().split(/\r?\n/).filter(Boolean)[0],
        status: asString(data.status) || 'new',
        date: asString(data.date),
        domain: asString(data.domain),
        complexity: asString(data.complexity),
        path: file.path,
      })
    }
    ideas.sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title))
    return { ideas }
  } catch (error) {
    console.error('Failed to load ideas from GitHub', error)
    return { ideas: [], error: 'Could not load ideas. Check brain/ideas and GITHUB_TOKEN.' }
  }
}

export async function getProjects(): Promise<{ projects: Project[]; error?: string }> {
  try {
    const files = await loadDirectory('projects')
    const projects: Project[] = []
    for (const file of files) {
      const raw = await (await fetch(file.download_url)).text()
      const { data, content } = matter(raw)
      projects.push({
        slug: file.name.replace(/\.md$/, ''),
        title: asString(data.title) || file.name.replace(/\.md$/, ''),
        status: asString(data.status),
        owner: asString(data.owner),
        progress: asProgress(data.progress),
        completed: asList(data.completed),
        remaining: asList(data.remaining || data.next),
        blockers: asList(data.blockers),
        description: asString(data.description) || content.trim().split(/\r?\n/).filter(Boolean).slice(0, 3).join(' '),
        path: file.path,
      })
    }
    projects.sort((a, b) => a.title.localeCompare(b.title))
    return { projects }
  } catch (error) {
    console.error('Failed to load projects from GitHub', error)
    return { projects: [], error: 'Could not load projects. Check brain/projects and GITHUB_TOKEN.' }
  }
}
