import { getProjects } from '@/lib/mission-control';

export default async function ProjectsPage() {
  const { projects, error } = await getProjects();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-3xl font-bold">Projects</h1>
      <p className="mb-2 text-sm text-gray-500">Track what is done, what remains, and what is blocked across your projects.</p>

      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {projects.length === 0 ? (
        <p className="text-gray-500">
          No projects found. Create markdown files in{" "}
          <code>brain/projects/</code> to see them here.
        </p>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => (
            <a
              href={`/projects/${project.slug}`}
              key={project.slug}
              className="block rounded border border-gray-200 bg-white/40 p-4 shadow-sm transition hover:border-blue-300 hover:bg-white"
            >
              <h2 className="text-xl font-semibold">{project.title}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
              {project.status && (
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-blue-600">
                  {project.status}
                </p>
              )}
              {project.owner && <span className="text-xs text-gray-500">Owner: {project.owner}</span>}
              </div>
              {project.progress !== undefined && (
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs text-gray-500"><span>Progress</span><span>{project.progress}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-200"><div className="h-full rounded-full bg-blue-600" style={{ width: `${project.progress}%` }} /></div>
                </div>
              )}
              {project.description && (
                <p className="mt-2 text-sm text-gray-700 line-clamp-3">
                  {project.description}
                </p>
              )}
              <div className="mt-3 grid gap-3 text-xs md:grid-cols-2">
                <div><strong className="text-emerald-700">Done:</strong> {project.completed?.length || 0}</div>
                <div><strong className="text-amber-700">Remaining:</strong> {project.remaining?.length || 0}</div>
              </div>
              {project.blockers?.length ? <p className="mt-2 text-xs text-red-700"><strong>Blocked:</strong> {project.blockers.join('; ')}</p> : null}
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
