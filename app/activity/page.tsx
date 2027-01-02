import { getRecentActivity } from '@/lib/activity';
import EmptyState from '@/components/EmptyState';

export const revalidate = 60;

export default async function ActivityPage() {
  const activity = await getRecentActivity(14);

  return (
    <main className="mc-page">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight text-slate-100">What Adi Worked On</h1>
      <p className="mb-8 text-sm text-slate-400">
        Recent activity pulled from <code>nightly/</code>, <code>memory/</code>, and{' '}
        <code>reports/</code> in the OpenClaw workspace / brain repo. This is a high-level log of
        what the agent has been doing and what needs attention.
      </p>

      {activity.length === 0 ? (
        <EmptyState
          icon="◷"
          title="No recent activity"
          description="Nightly summaries, memory logs, and reports will appear here as Mission Control records new work."
          actionHref="/"
          actionLabel="Return to overview"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {activity.map((day) => (
            <article
              key={`${day.source}-${day.date}`}
              className="mc-card mc-card-hover p-5"
            >
              <header className="mb-2 flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{day.title}</h2>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                    <span>{day.date}</span>
                    <span
                      className={
                        'inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ' +
                        (day.source === 'nightly'
                          ? 'border border-cyan-300/20 bg-cyan-400/10 text-cyan-200'
                          : day.source === 'memory'
                          ? 'border border-emerald-300/20 bg-emerald-400/10 text-emerald-200'
                          : 'border border-violet-300/20 bg-violet-400/10 text-violet-200')
                      }
                    >
                      {day.source === 'nightly'
                        ? 'Nightly'
                        : day.source === 'memory'
                        ? 'Memory'
                        : 'Report'}
                    </span>
                  </div>
                </div>
              </header>
              {day.summary && (
                <p className="text-sm text-slate-300 line-clamp-3">{day.summary}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
