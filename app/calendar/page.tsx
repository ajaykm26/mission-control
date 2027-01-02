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

async function loadCalendarMarkdown(): Promise<{ content: string; error?: string; empty?: boolean }> {
  try {
    const content = await fetchBrainFile('projects/calendar.md');
    return {
      content: content || '',
      empty: !content,
    };
  } catch (e) {
    console.error('Failed to load calendar from GitHub', e);
    return {
      content: '# Mission Control Calendar\n\nNo calendar file found yet.',
      error:
        'Could not load calendar from GitHub. Check brain/projects/calendar.md and GITHUB_TOKEN.',
    };
  }
}

export default async function CalendarPage() {
  const { content, error, empty } = await loadCalendarMarkdown();

  return (
    <main className="mc-page">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight text-slate-100">Calendar</h1>
      <p className="mb-8 max-w-2xl text-sm leading-6 text-slate-400">
        This view shows Adi&apos;s scheduled tasks and cron-based automations as tracked in
        <code className="mx-1">brain/projects/calendar.md</code>. Whenever new cron jobs or
        scheduled tasks are created, they should be recorded there so this calendar stays in sync.
      </p>
      {error && (
        <div className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}
      {empty ? (
        <EmptyState icon="◷" title="Calendar is clear" description="Scheduled tasks and automations will appear here when they are recorded in brain/projects/calendar.md." actionHref="/" actionLabel="Return to overview" />
      ) : (
        <section className="mc-card p-6 prose prose-invert max-w-none prose-sm prose-headings:text-slate-100 prose-p:text-slate-300 prose-a:text-violet-300 prose-strong:text-slate-100">
          <ReactMarkdown>{content}</ReactMarkdown>
        </section>
      )}
    </main>
  );
}
