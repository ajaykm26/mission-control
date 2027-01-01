import matter from 'gray-matter';
import ReactMarkdown from 'react-markdown';
import { github } from '@/lib/github';

export const revalidate = 60;

async function fetchBrainFile(relPath: string): Promise<string> {
  const data = await github.getFile(relPath);
  if (!data.content) throw new Error(`GitHub file has no content: ${relPath}`);
  const raw = Buffer.from(data.content, 'base64').toString('utf-8');
  const { content } = matter(raw);
  return content;
}

async function loadCalendarMarkdown(): Promise<{ content: string; error?: string }> {
  try {
    const content = await fetchBrainFile('projects/calendar.md');
    return {
      content: content || '# Mission Control Calendar\n\nNo entries yet.',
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
  const { content, error } = await loadCalendarMarkdown();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-3xl font-bold">Calendar</h1>
      <p className="mb-6 text-sm text-gray-500">
        This view shows Adi&apos;s scheduled tasks and cron-based automations as tracked in
        <code className="mx-1">brain/projects/calendar.md</code>. Whenever new cron jobs or
        scheduled tasks are created, they should be recorded there so this calendar stays in sync.
      </p>
      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}
      <section className="prose max-w-none prose-sm">
        <ReactMarkdown>{content}</ReactMarkdown>
      </section>
    </main>
  );
}
