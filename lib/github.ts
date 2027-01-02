// Server-only module: imported only by Next.js server components and route handlers.

const GITHUB_API = 'https://api.github.com'

export type GitHubErrorKind =
  | 'configuration'
  | 'not_found'
  | 'unauthorized'
  | 'forbidden'
  | 'rate_limited'
  | 'bad_request'
  | 'server'
  | 'network'
  | 'invalid_response'
  | 'unknown'

export class GitHubClientError extends Error {
  readonly name = 'GitHubClientError'
  readonly kind: GitHubErrorKind
  readonly status?: number
  readonly pathname?: string
  readonly retryAfter?: string

  constructor(
    message: string,
    options: {
      kind: GitHubErrorKind
      status?: number
      pathname?: string
      retryAfter?: string
    },
  ) {
    super(message)
    this.kind = options.kind
    this.status = options.status
    this.pathname = options.pathname
    this.retryAfter = options.retryAfter
  }
}

export interface GitHubContentEntry {
  type: 'file' | 'dir' | string
  name: string
  path: string
  sha?: string
  download_url?: string | null
}

export interface GitHubContentFile extends GitHubContentEntry {
  type: 'file'
  content?: string
  encoding?: string
}

export interface GitHubCommit {
  commit?: {
    author?: {
      name?: string
      date?: string
    }
  }
}

type NextFetchInit = RequestInit & {
  next?: { revalidate?: number }
}

function encodeRepoPath(pathname: string): string {
  return pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

function errorKind(status: number, rateLimitRemaining?: string | null): GitHubErrorKind {
  if (status === 401) return 'unauthorized'
  if (status === 403 && rateLimitRemaining === '0') return 'rate_limited'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 429) return 'rate_limited'
  if (status >= 400 && status < 500) return 'bad_request'
  if (status >= 500) return 'server'
  return 'unknown'
}

function describeError(kind: GitHubErrorKind, pathname: string, status?: number): string {
  if (kind === 'configuration') return 'GitHub write access is not configured'
  if (kind === 'not_found') return `GitHub resource not found: ${pathname}`
  if (kind === 'unauthorized') return 'GitHub authentication failed'
  if (kind === 'forbidden') return 'GitHub access was denied'
  if (kind === 'rate_limited') return 'GitHub API rate limit exceeded'
  if (kind === 'bad_request') return `GitHub rejected the request: ${pathname}`
  if (kind === 'server') return 'GitHub is temporarily unavailable'
  return `GitHub request failed${status ? ` (${status})` : ''}: ${pathname}`
}

function config() {
  return {
    owner: process.env.GITHUB_OWNER?.trim() || 'ajaykm26',
    repo: process.env.GITHUB_REPO?.trim() || 'brain',
    token: process.env.GITHUB_TOKEN,
  }
}

export class GitHubClient {
  private repositoryPath(pathname: string): string {
    const { owner, repo } = config()
    const encoded = encodeRepoPath(pathname)
    return `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents${encoded ? `/${encoded}` : ''}`
  }

  private headers(json = false): Headers {
    const headers = new Headers({
      Accept: 'application/vnd.github.v3+json',
    })
    const token = config().token
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (json) headers.set('Content-Type', 'application/json')
    return headers
  }

  private async request<T>(url: string, init: NextFetchInit = {}, pathname = url): Promise<T> {
    let response: Response
    try {
      response = await fetch(url, {
        ...init,
        headers: init.headers || this.headers(Boolean(init.body)),
      })
    } catch {
      throw new GitHubClientError('Could not reach GitHub', { kind: 'network', pathname })
    }

    if (!response.ok) {
      const kind = errorKind(response.status, response.headers.get('x-ratelimit-remaining'))
      throw new GitHubClientError(describeError(kind, pathname, response.status), {
        kind,
        status: response.status,
        pathname,
        retryAfter: response.headers.get('retry-after') || undefined,
      })
    }

    try {
      return (await response.json()) as T
    } catch {
      throw new GitHubClientError('GitHub returned an invalid response', {
        kind: 'invalid_response',
        status: response.status,
        pathname,
      })
    }
  }

  private async requestText(url: string, pathname: string): Promise<string> {
    let response: Response
    try {
      response = await fetch(url, { headers: this.headers() })
    } catch {
      throw new GitHubClientError('Could not reach GitHub', { kind: 'network', pathname })
    }

    if (!response.ok) {
      const kind = errorKind(response.status, response.headers.get('x-ratelimit-remaining'))
      throw new GitHubClientError(describeError(kind, pathname, response.status), {
        kind,
        status: response.status,
        pathname,
        retryAfter: response.headers.get('retry-after') || undefined,
      })
    }

    return response.text()
  }

  private requireToken(): void {
    if (!config().token) {
      throw new GitHubClientError('GITHUB_TOKEN is not configured', { kind: 'configuration' })
    }
  }

  async listDirectory(pathname = ''): Promise<GitHubContentEntry[]> {
    const endpoint = this.repositoryPath(pathname)
    const entries = await this.request<GitHubContentEntry[] | GitHubContentEntry>(endpoint, {
      next: { revalidate: 60 },
    }, pathname || '/')
    if (!Array.isArray(entries)) {
      throw new GitHubClientError(`GitHub path is not a directory: ${pathname || '/'}`, {
        kind: 'invalid_response',
        pathname,
      })
    }
    return entries
  }

  async getFile(pathname: string, cache?: 'no-store'): Promise<GitHubContentFile> {
    const endpoint = this.repositoryPath(pathname)
    const file = await this.request<GitHubContentFile>(endpoint, {
      cache,
      next: cache ? undefined : { revalidate: 60 },
    }, pathname)
    if (file.type !== 'file') {
      throw new GitHubClientError(`GitHub path is not a file: ${pathname}`, {
        kind: 'invalid_response',
        pathname,
      })
    }
    return file
  }

  async getDownloadText(downloadUrl: string): Promise<string> {
    return this.requestText(downloadUrl, downloadUrl)
  }

  async getLatestCommit(pathname: string): Promise<GitHubCommit[]> {
    const { owner, repo } = config()
    const endpoint = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?path=${encodeURIComponent(pathname)}&per_page=1`
    return this.request<GitHubCommit[]>(endpoint, { next: { revalidate: 60 } }, `commits?path=${pathname}`)
  }

  async putFile(pathname: string, content: string, message: string, sha?: string): Promise<GitHubContentFile> {
    this.requireToken()
    return this.request<GitHubContentFile>(this.repositoryPath(pathname), {
      method: 'PUT',
      headers: this.headers(true),
      cache: 'no-store',
      body: JSON.stringify({
        message,
        content: Buffer.from(content, 'utf-8').toString('base64'),
        ...(sha ? { sha } : {}),
      }),
    }, pathname)
  }
}

export const github = new GitHubClient()

export function isGitHubClientError(error: unknown): error is GitHubClientError {
  return error instanceof GitHubClientError
}
