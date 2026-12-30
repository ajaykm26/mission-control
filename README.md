# Mission Control

Mission Control is your web UI for the `brain` repo (`ajaykm26/brain`): a Next.js app that reads and writes Markdown notes (daily, research, projects, conversations) and presents them in a focused, dark, Obsidian/Linear‑style interface.

Key features:
- Reads documents from **GitHub** via the GitHub Contents API (no local DB).
- Inline editing with "Edit" / "Save" that writes changes back to `brain`.
- Quick actions to create new **daily** and **research** notes.
- "Last updated" metadata (author + timestamp) per document.
- Projects and Activity views for a higher‑level look at what’s going on.

---

## Local development

```bash
cd mission-control
npm install
npm run dev
```

By default the app expects:
- A `brain/` repo available (for local development this is typically `../brain`), and
- A GitHub token (`GITHUB_TOKEN`) in the environment when using the GitHub Contents API.

The dev server will print the local URL (for example `http://localhost:3000`).

---

## How it works

- Uses the GitHub Contents API to:
  - List Markdown docs in the `brain` repo.
  - Fetch individual doc contents.
  - Commit edits back via `/api/save-doc`.
- Parses YAML frontmatter for `title`, `date`, `category`, `tags` and passes that into the UI.
- Renders Markdown with GFM support and syntax‑highlighted code blocks.
- Groups docs into high‑level categories (daily, concepts, research, projects, conversations).
- Exposes project and activity pages that read from `brain/projects` and from the local `nightly/` + `memory/` logs in the OpenClaw workspace.

Example frontmatter:

```yaml
---
title: "Document Title"
date: "2026-03-13"
category: "daily|concepts|research|projects|conversations"
tags: ["tag1", "tag2"]
---

Your content here...
```

If frontmatter is missing, the filename is used as the title and the parent folder as the category.

---

## Routes

| Route                 | Description                                                     |
|-----------------------|-----------------------------------------------------------------|
| `/`                   | Home — recent docs + category overview                         |
| `/doc/[...slug]`      | Individual document viewer with inline editing                  |
| `/projects`           | List of project overview docs from `brain/projects`            |
| `/projects/[slug]`    | Single project detail page (e.g. Mission Control, PropPulse)   |
| `/activity`           | High‑level view of recent nightly + memory logs ("What Adi did") |

---

## Stack

- **Next.js 14** App Router
- **Tailwind CSS** + `@tailwindcss/typography`
- **gray-matter** — frontmatter parsing
- **react-markdown** + **remark-gfm** + **rehype-highlight** — Markdown rendering
- No database — data is Markdown in GitHub `brain` + local workspace logs
## Mission Control tracking

Mission Control keeps the existing Markdown-first workflow and adds structured views for the work that OpenClaw produces:

- `/activity` shows activity records from `mission-control/activity/` alongside nightly, memory, and report notes.
- `/ideas` reads daily idea notes from `brain/ideas/` and tracks them from `new` through `shipped`.
- `/projects` understands `status`, `progress`, `completed`, `remaining`, and `blockers` frontmatter.

Example project frontmatter:

```yaml
---
title: Mission Control
status: active
progress: 40
owner: Ajay
completed:
  - Repository review
remaining:
  - Activity ingestion
  - Project detail dashboard
blockers: []
---
```

### Recording OpenClaw activity

`POST /api/activity` creates an immutable Markdown activity record in the configured brain repository. It requires both `GITHUB_TOKEN` and `MISSION_CONTROL_INGEST_TOKEN`; send the latter as `Authorization: Bearer <token>`. The request body accepts `title`, `summary`, and optional `status`, `type`, `project`, and ISO-8601 `timestamp` fields.
