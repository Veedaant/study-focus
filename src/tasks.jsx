import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const KEY = 'focus-tasks-v1'
const Ctx = createContext(null)
export const useTasks = () => useContext(Ctx)

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}

export const taskStart = (t) => new Date(`${t.date}T${t.time || '00:00'}`).getTime()

export function TasksProvider({ children }) {
  const [tasks, setTasks] = useState(load)
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(tasks))
    } catch {
      /* ignore */
    }
  }, [tasks])

  const addTask = useCallback((t) => setTasks((s) => [...s, { id: crypto.randomUUID(), done: false, notified: false, ...t }]), [])
  const updateTask = useCallback((id, patch) => setTasks((s) => s.map((t) => (t.id === id ? { ...t, ...patch } : t))), [])
  const removeTask = useCallback((id) => setTasks((s) => s.filter((t) => t.id !== id)), [])
  const dismissToast = useCallback((id) => setToasts((s) => s.filter((x) => x.id !== id)), [])

  // Reminder watcher: checks every 20s for tasks whose reminder time has arrived.
  useEffect(() => {
    const check = () => {
      const now = Date.now()
      const due = tasks.filter(
        (t) => !t.done && !t.notified && t.time && t.remind !== '' && t.remind != null &&
          now >= taskStart(t) - Number(t.remind) * 60000 && now < taskStart(t) + 3600000,
      )
      if (!due.length) return
      due.forEach((t) => {
        const msg = Number(t.remind) ? `Starts in ${t.remind} min (${t.time})` : `Starting now (${t.time})`
        setToasts((s) => [...s, { id: t.id + now, title: t.title, msg }])
        try {
          if ('Notification' in window && Notification.permission === 'granted')
            new Notification(`📚 ${t.title}`, { body: msg, icon: '/favicon.svg' })
        } catch {
          /* ignore */
        }
      })
      setTasks((s) => s.map((t) => (due.some((d) => d.id === t.id) ? { ...t, notified: true } : t)))
    }
    check()
    const id = setInterval(check, 20000)
    return () => clearInterval(id)
  }, [tasks])

  return (
    <Ctx.Provider value={{ tasks, addTask, updateTask, removeTask }}>
      {children}
      <div className="fixed left-1/2 top-20 z-50 flex w-[min(380px,calc(100vw-24px))] -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="card flex items-start gap-3 p-3" role="status">
            <span className="text-2xl">⏰</span>
            <div className="flex-1">
              <div className="font-display text-xl text-berry">{t.title}</div>
              <div className="text-sm">{t.msg}</div>
            </div>
            <button onClick={() => dismissToast(t.id)} className="text-berry" title="Dismiss">✕</button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
