import matter from "gray-matter";
import EmptyState from "@/components/EmptyState";

interface Project {
  slug: string;
  title: string;
  status?: string;
  description?: string;
}

const GITHUB_OWNER = "ajaykm26";
const GITHUB_REPO = "brain";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_API = "https://api.github.com";

async function githubFetch(pathname: string) {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
  };
  if (GITHUB_TOKEN) {
    headers["Authorization"] = `Bearer ${GITHUB_TOKEN}`;
  }

  const res = await fetch(`${GITHUB_API}${pathname}`, {
    headers,
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.status} ${pathname}`);
  }

  return res.json();
}

async function getProjects(): Promise<{ projects: Project[]; error?: string }> {
  // List files in brain/projects via GitHub contents API
  try {
    const items = (await githubFetch(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/projects`
    )) as any[];

    const files = items.filter(
      (item) => item.type === "file" && item.name.endsWith(".md")
    );

    const projects: Project[] = [];

    for (const file of files) {
      const rawRes = await fetch(file.download_url);
      const raw = await rawRes.text();
      const { data, content } = matter(raw);

      const slug = file.name.replace(/\.md$/, "");

      projects.push({
        slug,
        title: (data.title as string) || slug,
        status:
          (data.status as string) || (data.milestones as string) || undefined,
        description: content.trim().split("\n").slice(0, 3).join(" "),
      });
    }

    projects.sort((a, b) => a.title.localeCompare(b.title));

    return { projects };
  } catch (e) {
    console.error("Failed to load projects from GitHub", e);
    return {
      projects: [],
      error:
        "Could not load projects from GitHub. Check brain/projects/* and GITHUB_TOKEN.",
    };
  }
}

export default async function ProjectsPage() {
  const { projects, error } = await getProjects();

  return (
    <main className="mc-page">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight text-slate-100">Projects</h1>
      <p className="mb-8 max-w-2xl text-sm leading-6 text-slate-400">
        High-level view of active projects pulled from{" "}
        <code>brain/projects</code>.
      </p>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {projects.length === 0 ? (
        <EmptyState
          icon="◈"
          title="No projects yet"
          description="Projects will appear here when Markdown files are added to brain/projects."
          actionHref="/"
          actionLabel="Return to overview"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <a
              href={`/projects/${project.slug}`}
              key={project.slug}
              className="block mc-card mc-card-hover p-5"
            >
              <h2 className="text-lg font-semibold text-slate-100">{project.title}</h2>
              {project.status && (
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-violet-300">
                  {project.status}
                </p>
              )}
              {project.description && (
                <p className="mt-2 text-sm text-slate-300 line-clamp-3">
                  {project.description}
                </p>
              )}
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
