import { github } from '@/lib/github'
import { normalizeIdea, normalizeProject, type IdeaRecord, type ProjectRecord } from '@/lib/models'

export type ProjectStatus = ProjectRecord['status']
export type Idea = IdeaRecord
export type Project = ProjectRecord

async function loadDirectory(dir: string) {
  const items = await github.listDirectory(dir)
  return items.filter((item) => item.type === 'file' && item.name.endsWith('.md'))
}

export async function getIdeas(): Promise<{ ideas: Idea[]; error?: string }> {
  try {
    const files = await loadDirectory('ideas')
    const ideas: Idea[] = []
    for (const file of files) {
      if (!file.download_url) continue
      const raw = await github.getDownloadText(file.download_url)
      ideas.push(normalizeIdea(raw, file.path))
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
      if (!file.download_url) continue
      const raw = await github.getDownloadText(file.download_url)
      projects.push(normalizeProject(raw, file.path))
    }
    projects.sort((a, b) => a.title.localeCompare(b.title))
    return { projects }
  } catch (error) {
    console.error('Failed to load projects from GitHub', error)
    return { projects: [], error: 'Could not load projects. Check brain/projects and GITHUB_TOKEN.' }
  }
}
