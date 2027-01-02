import { github } from '@/lib/github'
import { normalizeDocument, type DocumentRecord } from '@/lib/models'

export interface DocMeta {
  slug: string[]
  title: string
  date?: string
  category?: string
  tags?: string[]
  path: string
}

export type Doc = DocumentRecord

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

function pathToSlug(filePath: string): string[] {
  return filePath.replace(/\.md$/, '').split('/')
}

function titleFromSlug(slug: string[]): string {
  const last = slug[slug.length - 1]
  return last.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

async function getLastCommit(path: string): Promise<{ author?: string; date?: string }> {
  try {
    const commits = await github.getLatestCommit(path)
    if (!Array.isArray(commits) || commits.length === 0) return {}
    const commit = commits[0]
    return { author: commit.commit?.author?.name, date: commit.commit?.author?.date }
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
      return { slug, title: titleFromSlug(slug), path }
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
    const document = normalizeDocument(raw, filePath)
    const { author, date } = await getLastCommit(filePath)
    return { ...document, lastCommitAuthor: author, lastCommitDate: date }
  } catch (e) {
    console.error('Failed to fetch doc:', e)
    return null
  }
}
