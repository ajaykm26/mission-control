import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/Sidebar';
import Link from 'next/link';
import { getAllDocs } from '@/lib/docs';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Mission Control',
  description: 'Your personal knowledge base',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const docs = await getAllDocs();

  return (
    <html lang="en">
      <body className="flex h-screen overflow-hidden text-[#e6eaf2]">
        <Sidebar docs={docs} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-white/[0.07] bg-[#0b0f1a]/80 px-4 py-3 backdrop-blur-xl md:hidden">
            <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-violet-400 to-cyan-400 text-xs">✦</span>
              Mission Control
            </Link>
            <nav className="flex items-center gap-3 text-xs text-slate-400">
              <Link href="/projects">Projects</Link>
              <Link href="/tasks">Tasks</Link>
              <Link href="/calendar">Calendar</Link>
            </nav>
          </header>
          <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
        </div>
      </body>
    </html>
  );
}
