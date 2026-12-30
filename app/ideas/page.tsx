import { getIdeas } from '@/lib/mission-control'

export const revalidate = 60

const statusStyles: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700 border-blue-100',
  reviewing: 'bg-amber-50 text-amber-700 border-amber-100',
  approved: 'bg-violet-50 text-violet-700 border-violet-100',
  building: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  shipped: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  dismissed: 'bg-gray-100 text-gray-600 border-gray-200',
}

export default async function IdeasPage() {
  const { ideas, error } = await getIdeas()
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-2 text-3xl font-bold">Ideas</h1>
      <p className="mb-6 text-sm text-gray-500">Daily automation and product ideas, tracked from suggestion to shipped.</p>
      {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
      {ideas.length === 0 ? (
        <div className="rounded border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
          No ideas yet. Add Markdown files under <code>brain/ideas/</code> with title, date, and status frontmatter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ideas.map((idea) => {
            const status = (idea.status || 'new').toLowerCase()
            return (
              <article key={idea.slug} className="rounded border border-gray-200 bg-white/40 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold">{idea.title}</h2>
                  <span className={`rounded-full border px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${statusStyles[status] || statusStyles.new}`}>{status}</span>
                </div>
                <div className="mt-2 flex gap-3 text-xs text-gray-500">
                  {idea.date && <span>{idea.date}</span>}
                  {idea.domain && <span>{idea.domain}</span>}
                  {idea.complexity && <span>{idea.complexity}</span>}
                </div>
                {idea.problem && <p className="mt-3 text-sm text-gray-700"><strong>Problem:</strong> {idea.problem}</p>}
                {idea.proposal && <p className="mt-2 text-sm text-gray-700"><strong>Proposal:</strong> {idea.proposal}</p>}
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}
