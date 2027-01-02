import { github } from '@/lib/github'

export interface DocMeta {
  slug: string[]
  title: string
  date?: string
  category?: string
  tags?: string[]
  path: string
}

export interface Doc extends DocMeta {
  content: string
  frontmatter: Record<string, string>
  lastCommitAuthor?: string
  lastCommitDate?: string
}

// Recursively get all .md files from the repo
async function getAllFiles(dir = ''): Promise<{ path: string; download_url?: string | null }[]> {
  const items = await github.listDirectory(dir)
  const files: { path: string; download_url?: string | null }[] = []
  for (const item of items) {
    if (item.type === 'file' && item.name.endsWith('.md') && item.name !== 'README.md') {
      files.push({ path: item.path, download_url: item.download_url })
    } else if (item.type === 'dir') {
      const sub = await getAllFiles(item.path)
      files.push(...sub)
    }
  }
  return files
}

function parseFrontmatter(raw: string): { frontmatter: Record<string, string>; content: string } {
  const frontmatter: Record<string, string> = {}
  let content = raw

  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/m)
  if (match) {
    const block = match[1]
    content = match[2]
    for (const line of block.split('\n')) {
      const idx = line.indexOf(':')
      if (idx === -1) continue
      const key = line.slice(0, idx).trim()
      const value = line
        .slice(idx + 1)
        .trim()
        .replace(/^[["']|[["']$/g, '')
        .replace(/^\[|\]$/g, '')
      frontmatter[key] = value
    }
  }

  return { frontmatter, content }
}

function pathToSlug(filePath: string): string[] {
  return filePath.replace(/\.md$/, '').split('/')
}

function titleFromSlug(slug: string[]): string {
  const last = slug[slug.length - 1]
  return last
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

async function getLastCommit(path: string): Promise<{ author?: string; date?: string }> {
  try {
    const commits = await github.getLatestCommit(path)
    if (!Array.isArray(commits) || commits.length === 0) return {}
    const commit = commits[0]
    const authorName: string | undefined = commit.commit?.author?.name
    const date: string | undefined = commit.commit?.author?.date
    return { author: authorName, date }
  } catch (e) {
    console.error('Failed to fetch last commit for', path, e)
    return {}
  }
}

export async function getAllDocs(): Promise<DocMeta[]> {
  try {
    const files = await getAllFiles()
    return files.map(({ path }) => {
      const slug = pathToSlug(path)
      return {
        slug,
        title: titleFromSlug(slug),
        path,
      }
    })
  } catch (e) {
    console.error('Failed to fetch docs:', e)
    return []
  }
}

export async function getDoc(slug: string[]): Promise<Doc | null> {
  const filePath = slug.join('/') + '.md'
  try {
    const items = await github.getFile(filePath)
    if (!items.content) throw new Error(`GitHub file has no content: ${filePath}`)
    const raw = Buffer.from(items.content, 'base64').toString('utf-8')
    const { frontmatter, content } = parseFrontmatter(raw)

    const slugArr = pathToSlug(filePath)

    const { author, date } = await getLastCommit(filePath)

    return {
      slug: slugArr,
      title: frontmatter.title || titleFromSlug(slugArr),
      date: frontmatter.date,
      category: frontmatter.category,
      tags: frontmatter.tags ? frontmatter.tags.split(',').map((t: string) => t.trim()) : [],
      path: filePath,
      content,
      frontmatter,
      lastCommitAuthor: author,
      lastCommitDate: date,
    }
  } catch (e) {
    console.error('Failed to fetch doc:', e)
    return null
  }
}
