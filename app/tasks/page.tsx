import matter from 'gray-matter';
import ReactMarkdown from 'react-markdown';
import EmptyState from '@/components/EmptyState';

export const revalidate = 60;

const GITHUB_OWNER = 'ajaykm26';
const GITHUB_REPO = 'brain';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_API = 'https://api.github.com';

async function fetchBrainFile(relPath: string): Promise<string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
  };
  if (GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
  }

  const res = await fetch(
    `${GITHUB_API}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${relPath}`,
    {
      headers,
      next: { revalidate: 60 },
    },
  );

  if (!res.ok) {
    throw new Error(`GitHub fetch failed for ${relPath}: ${res.status}`);
  }

  const data = (await res.json()) as { content: string };
  const raw = Buffer.from(data.content, 'base64').toString('utf-8');
  const { content } = matter(raw);
  return content;
}

async function loadTaskBoardMarkdown(): Promise<{ content: string; error?: string; empty?: boolean }> {
  try {
    const content = await fetchBrainFile('projects/task-board.md');
    return {
      content: content || '',
      empty: !content,
    };
  } catch (e) {
    console.error('Failed to load task board from GitHub', e);
    return {
      content: '# Mission Control Task Board\n\nNo task board file found yet.',
      error:
        'Could not load task board from GitHub. Check brain/projects/task-board.md and GITHUB_TOKEN.',
    };
  }
}

export default async function TasksPage() {
  const { content, error, empty } = await loadTaskBoardMarkdown();

  return (
    <main className="mc-page">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight text-slate-100">Task Board</h1>
      <p className="mb-8 max-w-2xl text-sm leading-6 text-slate-400">
        This board shows tasks for Ajay and Adi as tracked in
        <code className="mx-1">brain/projects/task-board.md</code>. All ongoing work should be
        represented here with a status and assignee.
      </p>
      {error && (
        <div className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}
      {empty ? (
        <EmptyState icon="✓" title="No tasks on the board" description="Add an item to brain/projects/task-board.md with a status and assignee to see it here." actionHref="/" actionLabel="Return to overview" />
      ) : (
        <section className="mc-card p-6 prose prose-invert max-w-none prose-sm prose-headings:text-slate-100 prose-p:text-slate-300 prose-a:text-violet-300 prose-strong:text-slate-100">
          <ReactMarkdown>{content}</ReactMarkdown>
        </section>
      )}
    </main>
  );
}
