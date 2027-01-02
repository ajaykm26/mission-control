'use client';

import { useState, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import type { DocMeta } from '@/lib/docs';

interface SidebarProps {
  docs: DocMeta[];
}

const GROUP_ORDER = ['daily', 'concepts', 'research', 'projects', 'conversations'];

const GROUP_ICONS: Record<string, string> = {
  daily: '📅',
  concepts: '💡',
  research: '🔬',
  projects: '🚀',
  conversations: '💬',
};

function formatShortDate(date: string) {
  if (!date) return '';
  try {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export default function Sidebar({ docs }: SidebarProps) {
  const pathname = usePathname();
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    if (!search.trim()) return docs;
    const q = search.toLowerCase();
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.category ?? '').toLowerCase().includes(q) ||
        (d.tags ?? []).some((t) => t.toLowerCase().includes(q)),
    );
  }, [docs, search]);

  const grouped = useMemo(() => {
    const groups: Record<string, DocMeta[]> = {};
    for (const doc of filtered) {
      const group = doc.slug[0] || 'other';
      if (!groups[group]) groups[group] = [];
      groups[group].push(doc);
    }
    return groups;
  }, [filtered]);

  const groupOrder = [
    ...GROUP_ORDER.filter((g) => grouped[g]),
    ...Object.keys(grouped).filter((g) => !GROUP_ORDER.includes(g)),
  ];

  function toggleGroup(group: string) {
    setCollapsed((prev) => ({ ...prev, [group]: !prev[group] }));
  }

  function isActive(doc: DocMeta) {
    return pathname === `/doc/${doc.slug.join('/')}`;
  }

  return (
    <aside className="hidden w-[264px] flex-shrink-0 flex-col border-r border-white/[0.07] bg-[#0b0f1a]/90 backdrop-blur-xl md:flex">
      {/* ── Header ── */}
      <div className="border-b border-white/[0.07] px-4 pb-4 pt-5">
        <Link
          href="/"
          className="flex items-center gap-2 mb-2 hover:opacity-75 transition-opacity"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-400 to-cyan-400 text-sm shadow-lg shadow-violet-900/30">🧠</span>
          <span className="text-sm font-semibold tracking-tight text-slate-100">Mission Control</span>
        </Link>
        <div className="mb-4 mt-5 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Link
            href="/projects"
            className={`rounded-md border px-2.5 py-1.5 text-[11px] transition-colors ${
              pathname === '/projects'
                ? 'border-violet-400/40 bg-violet-400/10 text-violet-100'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-100'
            }`}
          >
            Projects
          </Link>
          <Link
            href="/tasks"
            className={`rounded-md border px-2.5 py-1.5 text-[11px] transition-colors ${
              pathname === '/tasks'
                ? 'border-violet-400/40 bg-violet-400/10 text-violet-100'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-100'
            }`}
          >
            Tasks
          </Link>
          <Link
            href="/calendar"
            className={`rounded-md border px-2.5 py-1.5 text-[11px] transition-colors ${
              pathname === '/calendar'
                ? 'border-violet-400/40 bg-violet-400/10 text-violet-100'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-100'
            }`}
          >
            Calendar
          </Link>
        </div>
        <div className="relative">
          <svg
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/[0.04] py-2 pl-8 pr-3 text-xs text-slate-200 outline-none transition-colors placeholder:text-slate-600 focus:border-violet-400/60"
          />
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 overflow-y-auto py-4">
        {groupOrder.length === 0 && (
          <p className="px-4 py-3 text-xs text-slate-400">
            {search ? 'No results' : 'No documents'}
          </p>
        )}

        {groupOrder.map((group) => (
          <div key={group} className="mb-0.5">
            <button
              onClick={() => toggleGroup(group)}
              className="flex w-full items-center gap-1.5 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600 transition-colors hover:text-slate-300"
            >
              <span className="text-xs leading-none">{GROUP_ICONS[group] || '📁'}</span>
              <span className="flex-1 text-left">{group}</span>
              <svg
                className={`w-2.5 h-2.5 transition-transform duration-150 ${collapsed[group] ? '-rotate-90' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {!collapsed[group] && (
              <ul className="mb-1">
                {grouped[group].map((doc) => {
                  const active = isActive(doc);
                  return (
                    <li key={doc.slug.join('/')}>
                      <Link
                        href={`/doc/${doc.slug.join('/')}`}
                        className={`flex items-center justify-between px-3 py-1.5 text-xs transition-colors border-l-2 ${
                          active
                            ? 'border-violet-400 bg-violet-400/10 text-slate-100'
                            : 'border-transparent text-slate-500 hover:bg-white/[0.04] hover:text-slate-200'
                        }`}
                      >
                        <span className="truncate pl-2 flex-1">
                          {doc.title}
                        </span>
                        {doc.date && (
                          <span className="ml-1.5 text-[10px] text-slate-600 flex-shrink-0">
                            {formatShortDate(doc.date)}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </nav>

      {/* ── Footer ── */}
      <div className="border-t border-white/[0.07] px-4 py-3">
        <p className="text-[10px] text-slate-600">{docs.length} doc{docs.length !== 1 ? 's' : ''}</p>
      </div>
    </aside>
  );
}
