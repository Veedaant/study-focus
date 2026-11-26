import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'

const KEY = 'focus-sessions-v1'
const Ctx = createContext(null)

export const useTracker = () => useContext(Ctx)

export const fmt = (s) => {
  s = Math.max(0, Math.floor(s))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const p = (n) => String(n).padStart(2, '0')
  return `${p(h)}:${p(m)}:${p(sec)}`
}

export const fmtShort = (s) => {
  s = Math.floor(s)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m`
  return `${s}s`
}

export const dayKey = (ts) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}

export function TrackerProvider({ children }) {
  const [sessions, setSessions] = useState(load)
  // active: { kind: 'study' | 'off', seconds, label, startedAt } | null
  const [active, setActive] = useState(null)
  const [chatgptMode, setChatgptMode] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)

  const activeRef = useRef(active)
  activeRef.current = active

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(sessions))
    } catch {
      /* storage unavailable */
    }
  }, [sessions])

  useEffect(() => {
    const onVis = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Study counts only while this tab is visible (unless ChatGPT mode is on).
  // Off-time counts always, since you're scrolling in another tab/app.
  const counting =
    !!active && !active.manualPaused && (active.kind === 'off' || !hidden || chatgptMode)
  const pauseReason = !active || counting ? null : active.manualPaused ? 'manual' : 'tab'

  useEffect(() => {
    if (!counting) return
    const id = setInterval(() => {
      setActive((a) => (a ? { ...a, seconds: a.seconds + 1 } : a))
    }, 1000)
    return () => clearInterval(id)
  }, [counting])

  const save = useCallback((a) => {
    if (!a || a.seconds < 1) return
    setSessions((s) => [
      ...s,
      { id: crypto.randomUUID(), kind: a.kind, label: a.label, seconds: a.seconds, startedAt: a.startedAt },
    ])
  }, [])

  const stop = useCallback(() => {
    save(activeRef.current)
    setActive(null)
  }, [save])

  const start = useCallback(
    (kind, label = '') => {
      save(activeRef.current)
      setActive({ kind, label, seconds: 0, startedAt: Date.now(), manualPaused: false })
    },
    [save],
  )

  const pause = useCallback(() => setActive((a) => (a ? { ...a, manualPaused: true } : a)), [])
  const resume = useCallback(() => setActive((a) => (a ? { ...a, manualPaused: false } : a)), [])

  const addManual = useCallback((kind, seconds, label = '') => {
    if (seconds < 1) return
    setSessions((s) => [
      ...s,
      { id: crypto.randomUUID(), kind, label, seconds, startedAt: Date.now() },
    ])
  }, [])

  const deleteSession = useCallback((id) => setSessions((s) => s.filter((x) => x.id !== id)), [])
  const clearAll = useCallback(() => setSessions([]), [])

  // Save a running session if the page is closed/refreshed.
  useEffect(() => {
    const flush = () => {
      const a = activeRef.current
      if (!a || a.seconds < 1) return
      try {
        const cur = JSON.parse(localStorage.getItem(KEY)) || []
        cur.push({ id: crypto.randomUUID(), kind: a.kind, label: a.label, seconds: a.seconds, startedAt: a.startedAt })
        localStorage.setItem(KEY, JSON.stringify(cur))
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])

  const value = {
    sessions,
    active,
    counting,
    paused: !!active && !counting,
    pauseReason,
    chatgptMode,
    setChatgptMode,
    start,
    stop,
    pause,
    resume,
    addManual,
    deleteSession,
    clearAll,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
