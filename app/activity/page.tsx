import { getRecentActivity } from '@/lib/activity';

export const revalidate = 60;

export default async function ActivityPage() {
  const { activity, error } = await getRecentActivity(14);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-3xl font-bold">Daily Activity</h1>
      <p className="mb-8 text-sm text-gray-500">
        Recent OpenClaw work, automation results, and reports. Activity records can be ingested into
        <code className="mx-1">mission-control/activity/</code> for a durable timeline.
      </p>

      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error.message} ({error.kind})
        </div>
      )}

      {activity.length === 0 ? (
        <p className="text-gray-500">
          No activity files found yet. Nightly summaries in <code>nightly/</code>, daily memory logs
          mirrored into <code>brain/agent-memory/</code>, and daily reports in <code>reports/</code>{' '}
          will show up here automatically.
        </p>
      ) : (
        <div className="space-y-4">
          {activity.map((day) => (
            <article
              key={`${day.source}-${day.date}`}
              className="rounded border border-gray-200 bg-white/40 p-4 shadow-sm"
            >
              <header className="mb-2 flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{day.title}</h2>
                  <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                    <span>{day.date}</span>
                    <span
                      className={
                        'inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ' +
                        (day.source === 'nightly'
                          ? 'bg-blue-50 text-blue-700 border border-blue-100'
                        : day.source === 'memory'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : day.source === 'report'
                          ? 'bg-purple-50 text-purple-700 border border-purple-100'
                          : 'bg-amber-50 text-amber-700 border border-amber-100')
                      }
                    >
                      {day.source === 'nightly'
                        ? 'Nightly'
                        : day.source === 'memory'
                        ? 'Memory'
                        : day.source === 'report'
                        ? 'Report'
                        : 'Activity'}
                    </span>
                  </div>
                </div>
              </header>
              {day.summary && (
                <p className="text-sm text-gray-700 line-clamp-3">{day.summary}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
