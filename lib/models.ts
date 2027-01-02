import matter from 'gray-matter'

export type Frontmatter = Record<string, unknown>

export type ProjectStatus = 'planned' | 'active' | 'blocked' | 'done' | 'archived'
export type IdeaStatus = 'new' | 'reviewing' | 'approved' | 'building' | 'shipped' | 'dismissed'
export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done' | 'cancelled'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type ActivityStatus = 'queued' | 'running' | 'success' | 'failed' | 'blocked' | 'info' | 'unknown'
export type ActivitySource = 'nightly' | 'memory' | 'report' | 'activity'

export interface DocumentRecord {
  kind: 'document'
  slug: string[]
  title: string
  date?: string
  category?: string
  tags: string[]
  path: string
  content: string
  frontmatter: Frontmatter
  lastCommitAuthor?: string
  lastCommitDate?: string
}

export interface ProjectRecord {
  kind: 'project'
  slug: string
  title: string
  status: ProjectStatus
  description?: string
  owner?: string
  progress?: number
  completed: string[]
  remaining: string[]
  blockers: string[]
  milestones: string[]
  repos: string[]
  lastActivity?: string
  path: string
}

export interface TaskRecord {
  kind: 'task'
  id: string
  title: string
  status: TaskStatus
  priority?: TaskPriority
  dueDate?: string
  owner?: string
  project?: string
  description?: string
  path: string
}

export interface TaskBoardRecord {
  kind: 'task_board'
  title: string
  tasks: TaskRecord[]
  path: string
  content: string
  frontmatter: Frontmatter
}

export interface IdeaRecord {
  kind: 'idea'
  slug: string
  title: string
  problem?: string
  proposal?: string
  status: IdeaStatus
  date?: string
  domain?: string
  complexity?: string
  project?: string
  notes?: string
  links: string[]
  path: string
}

export interface ActivityRecord {
  kind: 'activity'
  date: string
  timestamp?: string
  source: ActivitySource
  type?: string
  title: string
  summary: string
  status: ActivityStatus
  project?: string
  sourceSession?: string
  sourceAutomation?: string
  links: string[]
  error?: string
  filePath: string
}

export interface ReportRecord {
  kind: 'report'
  date: string
  title: string
  summary: string
  content: string
  path: string
}

export interface DailyNoteRecord {
  kind: 'daily_note'
  date: string
  title: string
  summary: string
  content: string
  path: string
}

export type CalendarRecordKind = 'event' | 'automation' | 'recurring'

export interface CalendarRecord {
  kind: 'calendar_record'
  id: string
  title: string
  recordType: CalendarRecordKind
  date?: string
  start?: string
  end?: string
  recurrence?: string
  nextRun?: string
  lastRun?: string
  status?: string
  success?: boolean
  source?: string
  path: string
}

export interface CalendarDocument {
  kind: 'calendar'
  title: string
  records: CalendarRecord[]
  path: string
  content: string
  frontmatter: Frontmatter
}

export function parseMarkdown(raw: string): { data: Frontmatter; content: string } {
  const parsed = matter(raw)
  return { data: parsed.data as Frontmatter, content: parsed.content }
}

function asString(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    const result = String(value).trim()
    return result || undefined
  }
  return undefined
}

function asList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      const text = asString(item)
      return text ? [text] : []
    })
  }
  const text = asString(value)
  if (!text) return []
  return text
    .replace(/^\[|\]$/g, '')
    .split(/\r?\n|,/)
    .map((item) => item.replace(/^\s*-\s*/, '').trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
}

function asNumber(value: unknown): number | undefined {
  const number = typeof value === 'number' ? value : Number(asString(value))
  return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : undefined
}

function asDate(value: unknown): string | undefined {
  const text = asString(value)
  if (!text) return undefined
  return text.length > 10 && !Number.isNaN(Date.parse(text)) ? text.slice(0, 10) : text
}

function titleFromPath(path: string): string {
  const filename = path.split('/').pop() || path
  return filename
    .replace(/\.mdx?$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function dateFromPath(path: string): string {
  return path.split('/').pop()?.replace(/\.mdx?$/i, '') || path
}

function slugFromPath(path: string): string[] {
  return path.replace(/\.mdx?$/i, '').split('/').filter(Boolean)
}

function firstParagraph(content: string): string {
  const paragraph: string[] = []
  for (const line of content.split(/\r?\n/).map((item) => item.trim())) {
    if (!line) {
      if (paragraph.length) break
      continue
    }
    if (!line.startsWith('#')) paragraph.push(line.replace(/^[-*]\s+/, ''))
  }
  return paragraph.join(' ')
}

function normaliseEnum<T extends string>(value: unknown, values: readonly T[], fallback: T): T {
  const candidate = asString(value)?.toLowerCase().replace(/[ -]+/g, '_')
  return candidate && values.includes(candidate as T) ? candidate as T : fallback
}

function normaliseStatus(value: unknown): ProjectStatus {
  return normaliseEnum(value, ['planned', 'active', 'blocked', 'done', 'archived'] as const, 'planned')
}

function normaliseIdeaStatus(value: unknown): IdeaStatus {
  return normaliseEnum(value, ['new', 'reviewing', 'approved', 'building', 'shipped', 'dismissed'] as const, 'new')
}

function normaliseTaskStatus(value: unknown, checked = false): TaskStatus {
  if (checked) return 'done'
  return normaliseEnum(value, ['todo', 'in_progress', 'blocked', 'done', 'cancelled'] as const, 'todo')
}

function normalisePriority(value: unknown): TaskPriority | undefined {
  const candidate = asString(value)?.toLowerCase()
  return ['low', 'medium', 'high', 'urgent'].includes(candidate || '') ? candidate as TaskPriority : undefined
}

function normaliseActivityStatus(value: unknown): ActivityStatus {
  return normaliseEnum(value, ['queued', 'running', 'success', 'failed', 'blocked', 'info', 'unknown'] as const, 'unknown')
}

function objectValue(value: unknown): Frontmatter {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Frontmatter : {}
}

function normaliseTask(value: unknown, path: string, index: number, fallback?: Partial<TaskRecord>): TaskRecord {
  const item = objectValue(value)
  const checked = item.checked === true || item.completed === true
  const title = asString(item.title) || asString(item.name) || asString(item.task) || fallback?.title || `Task ${index + 1}`
  return {
    kind: 'task',
    id: asString(item.id) || `${path}#${index + 1}`,
    title,
    status: normaliseTaskStatus(item.status, checked),
    priority: normalisePriority(item.priority),
    dueDate: asDate(item.dueDate || item.due || item.date),
    owner: asString(item.owner) || asString(item.assignee),
    project: asString(item.project) || asString(item.projectSlug),
    description: asString(item.description) || asString(item.notes),
    path,
    ...fallback,
  }
}

export function normalizeDocument(raw: string, path: string): DocumentRecord {
  const { data, content } = parseMarkdown(raw)
  const slug = slugFromPath(path)
  return {
    kind: 'document',
    slug,
    title: asString(data.title) || titleFromPath(path),
    date: asDate(data.date),
    category: asString(data.category) || slug[0],
    tags: asList(data.tags),
    path,
    content,
    frontmatter: data,
  }
}

export function normalizeProject(raw: string, path: string): ProjectRecord {
  const { data, content } = parseMarkdown(raw)
  const slug = path.split('/').pop()?.replace(/\.mdx?$/i, '') || path
  return {
    kind: 'project',
    slug,
    title: asString(data.title) || titleFromPath(path),
    status: normaliseStatus(data.status),
    description: asString(data.description) || firstParagraph(content),
    owner: asString(data.owner),
    progress: asNumber(data.progress),
    completed: asList(data.completed),
    remaining: asList(data.remaining || data.next),
    blockers: asList(data.blockers),
    milestones: asList(data.milestones),
    repos: asList(data.repos || data.repositories || data.repository),
    lastActivity: asDate(data.lastActivity || data.last_activity),
    path,
  }
}

export function normalizeIdea(raw: string, path: string): IdeaRecord {
  const { data, content } = parseMarkdown(raw)
  const slug = path.split('/').pop()?.replace(/\.mdx?$/i, '') || path
  return {
    kind: 'idea',
    slug,
    title: asString(data.title) || titleFromPath(path),
    problem: asString(data.problem),
    proposal: asString(data.proposal) || firstParagraph(content),
    status: normaliseIdeaStatus(data.status),
    date: asDate(data.date || data.dateSuggested || data.date_suggested),
    domain: asString(data.domain),
    complexity: asString(data.complexity),
    project: asString(data.project) || asString(data.relatedProject),
    notes: asString(data.notes),
    links: asList(data.links || data.link),
    path,
  }
}

function parseTaskLines(content: string, path: string): TaskRecord[] {
  const lines = content.split(/\r?\n/)
  const tasks: TaskRecord[] = []
  let tableHeaders: string[] | undefined

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    if (trimmed.startsWith('|')) {
      const cells = trimmed.split('|').slice(1, -1).map((cell) => cell.trim())
      if (!tableHeaders && cells.some((cell) => /^task|title|status$/i.test(cell))) {
        tableHeaders = cells.map((cell) => cell.toLowerCase())
        continue
      }
      if (tableHeaders && cells.length === tableHeaders.length && !cells.every((cell) => /^[-:]+$/.test(cell))) {
        const row: Frontmatter = {}
        cells.forEach((cell, index) => { row[tableHeaders?.[index] || `column${index}`] = cell })
        tasks.push(normaliseTask(row, path, tasks.length))
      }
      continue
    }

    const checklist = trimmed.match(/^[-*+]\s+\[([ xX!])\]\s+(.+)$/)
    if (checklist) {
      const marker = checklist[1].toLowerCase()
      tasks.push(normaliseTask({ title: checklist[2].trim(), status: marker === '!' ? 'blocked' : undefined }, path, tasks.length, {
        status: marker === '!' ? 'blocked' : marker === 'x' ? 'done' : 'todo',
      }))
    }
  }
  return tasks
}

export function normalizeTaskBoard(raw: string, path: string): TaskBoardRecord {
  const { data, content } = parseMarkdown(raw)
  const source = data.tasks || data.items
  const values = Array.isArray(source) ? source : []
  const tasks = values.length ? values.map((item, index) => normaliseTask(item, path, index)) : parseTaskLines(content, path)
  return {
    kind: 'task_board',
    title: asString(data.title) || titleFromPath(path),
    tasks,
    path,
    content,
    frontmatter: data,
  }
}

export function normalizeActivity(raw: string, path: string, source: ActivitySource): ActivityRecord {
  const { data, content } = parseMarkdown(raw)
  const date = asDate(data.date || data.timestamp) || dateFromPath(path)
  return {
    kind: 'activity',
    date,
    timestamp: asString(data.timestamp),
    source,
    type: asString(data.type),
    title: asString(data.title) || `${source[0].toUpperCase()}${source.slice(1)} — ${date}`,
    summary: asString(data.summary) || firstParagraph(content),
    status: normaliseActivityStatus(data.status),
    project: asString(data.project) || asString(data.relatedProject),
    sourceSession: asString(data.sourceSession) || asString(data.session),
    sourceAutomation: asString(data.sourceAutomation) || asString(data.automation),
    links: asList(data.links || data.link),
    error: asString(data.error) || asString(data.blocker),
    filePath: path,
  }
}

export function normalizeReport(raw: string, path: string): ReportRecord {
  const { data, content } = parseMarkdown(raw)
  const date = asDate(data.date) || dateFromPath(path)
  return {
    kind: 'report',
    date,
    title: asString(data.title) || titleFromPath(path),
    summary: asString(data.summary) || firstParagraph(content),
    content,
    path,
  }
}

export function normalizeDailyNote(raw: string, path: string): DailyNoteRecord {
  const { data, content } = parseMarkdown(raw)
  const date = asDate(data.date) || dateFromPath(path)
  return {
    kind: 'daily_note',
    date,
    title: asString(data.title) || `Daily note — ${date}`,
    summary: asString(data.summary) || firstParagraph(content),
    content,
    path,
  }
}

function normaliseCalendarKind(value: unknown): CalendarRecordKind {
  const candidate = asString(value)?.toLowerCase()
  if (candidate === 'automation' || candidate === 'recurring') return candidate
  return 'event'
}

function normaliseCalendarRecord(value: unknown, path: string, index: number): CalendarRecord {
  const item = objectValue(value)
  const success = item.success === true || item.success === false ? item.success : undefined
  return {
    kind: 'calendar_record',
    id: asString(item.id) || `${path}#${index + 1}`,
    title: asString(item.title) || asString(item.name) || `Calendar entry ${index + 1}`,
    recordType: normaliseCalendarKind(item.type || item.kind),
    date: asDate(item.date),
    start: asString(item.start) || asString(item.startTime),
    end: asString(item.end) || asString(item.endTime),
    recurrence: asString(item.recurrence) || asString(item.repeat),
    nextRun: asString(item.nextRun) || asString(item.next_run),
    lastRun: asString(item.lastRun) || asString(item.last_run),
    status: asString(item.status),
    success,
    source: asString(item.source),
    path,
  }
}

function parseCalendarLines(content: string, path: string): CalendarRecord[] {
  return content.split(/\r?\n/).flatMap((line, index) => {
    const match = line.trim().match(/^[-*+]\s+(?:(\d{4}-\d{2}-\d{2})(?:\s+[^—–-]+)?\s*[—–-]\s+)?(.+)$/)
    return match ? [normaliseCalendarRecord({ date: match[1], title: match[2] }, path, index)] : []
  })
}

export function normalizeCalendar(raw: string, path: string): CalendarDocument {
  const { data, content } = parseMarkdown(raw)
  const source = data.events || data.calendar || data.records
  const values = Array.isArray(source) ? source : []
  return {
    kind: 'calendar',
    title: asString(data.title) || titleFromPath(path),
    records: values.length ? values.map((item, index) => normaliseCalendarRecord(item, path, index)) : parseCalendarLines(content, path),
    path,
    content,
    frontmatter: data,
  }
}
