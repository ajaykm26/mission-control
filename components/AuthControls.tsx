'use client'

import { FormEvent, useEffect, useState } from 'react'

export default function AuthControls() {
  const [authenticated, setAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/auth')
      .then((response) => response.json())
      .then((data: { authenticated?: boolean }) => setAuthenticated(data.authenticated === true))
      .catch(() => setAuthenticated(false))
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Sign-in failed')
      }
      setPassword('')
      setAuthenticated(true)
      window.location.reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    await fetch('/api/auth', { method: 'DELETE' })
    setAuthenticated(false)
    window.location.reload()
  }

  if (authenticated) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-emerald-400/80">Signed in</span>
        <button type="button" onClick={signOut} className="text-[10px] text-[#666] hover:text-[#aaa]">
          Sign out
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={signIn} className="space-y-1.5">
      <div className="flex gap-1.5">
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Edit password"
          aria-label="Edit password"
          className="min-w-0 flex-1 rounded border border-[#2a2a2a] bg-[#1c1c1c] px-2 py-1 text-[10px] text-[#ddd] outline-none focus:border-[#6d4fc4]"
        />
        <button
          type="submit"
          disabled={busy || password.length === 0}
          className="rounded border border-[#2a2a2a] px-2 py-1 text-[10px] text-[#aaa] hover:text-[#eee] disabled:opacity-40"
        >
          {busy ? '…' : 'Sign in'}
        </button>
      </div>
      {error && <p className="text-[10px] text-rose-400/80">{error}</p>}
    </form>
  )
}
