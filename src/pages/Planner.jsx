import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { dayKey, useTracker } from '../store.jsx'
import { taskStart, useTasks } from '../tasks.jsx'
import * as gcal from '../lib/gcal.js'
import { Star } from '../components/Doodles.jsx'

const REMIND = [
  ['', 'No reminder'],
  ['0', 'At start time'],
  ['5', '5 min before'],
  ['10', '10 min before'],
  ['15', '15 min before'],
  ['30', '30 min before'],
  ['60', '1 hour before'],
]

const blank = (date) => ({ title: '', subject: '', date, time: '', duration: 45, remind: '10' })

function dayLabel(key, todayKey) {
  const d = new Date(`${key}T00:00`)
  const tmr = new Date(`${todayKey}T00:00`)
  tmr.setDate(tmr.getDate() + 1)
  if (key === todayKey) return 'Today'
  if (key === dayKey(tmr)) return 'Tomorrow'
  return d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })
}

function CalendarPanel({ onImport, importedIds }) {
  const [connected, setConnected] = useState(() => !!gcal.getToken())
  const [events, setEvents] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const refresh = async () => {
    setBusy(true)
    setError('')
    try {
      setEvents(await gcal.listEvents(14))
    } catch (e) {
      setError(e.message)
      if (!gcal.getToken()) setConnected(false)
    }
    setBusy(false)
  }

  useEffect(() => gcal.preloadGis(), [])

  useEffect(() => {
    if (connected) refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected])

  const connect = async () => {
    setError('')
    try {
      await gcal.signIn()
      setConnected(true)
    } catch (e) {
      setError(e.message)
    }
  }

  if (!gcal.gcalConfigured)
    return (
      <section className="card p-5">
        <div className="label mb-2">Google Calendar</div>
        <p className="text-sm">
          Not connected yet. Add your Google OAuth Client ID as <code className="rounded bg-berry-100 px-1">VITE_GOOGLE_CLIENT_ID</code> in{' '}
          <code className="rounded bg-berry-100 px-1">.env.local</code> and restart the dev server. Steps are in <b>SETUP.md</b>.
        </p>
      </section>
    )

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="label">Google Calendar · next 14 days</div>
        {connected ? (
          <div className="flex gap-2">
            <button onClick={refresh} className="btn btn-ghost btn-sm" disabled={busy}>{busy ? '…' : '↻'}</button>
            <button onClick={() => { gcal.signOut(); setConnected(false); setEvents([]) }} className="btn btn-ghost btn-sm">Disconnect</button>
          </div>
        ) : (
          <button onClick={connect} className="btn btn-sm">Connect Google</button>
        )}
      </div>
      {error && <p className="mb-2 text-sm font-semibold text-berry">{error}</p>}
      {!connected ? (
        <p className="text-sm opacity-80">Connect to see your events here and send study tasks to your calendar.</p>
      ) : events.length === 0 ? (
        <p className="text-sm opacity-80">{busy ? 'Loading…' : 'No upcoming events.'}</p>
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {events.map((ev) => {
            const start = ev.start?.dateTime || ev.start?.date
            const d = new Date(start)
            return (
              <li key={ev.id} className="flex items-center justify-between gap-2 rounded-xl bg-berry-100/60 px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-bold">{ev.summary || '(no title)'}</span>
                  <span className="text-xs opacity-70">
                    {d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                    {ev.start?.dateTime && ` · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                  </span>
                </span>
                {importedIds.has(ev.id) ? (
                  <span className="text-xs font-bold text-leaf">✓ in planner</span>
                ) : (
                  <button onClick={() => onImport(ev)} className="btn btn-ghost btn-sm shrink-0">+ Task</button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default function Planner() {
  const { tasks, addTask, updateTask, removeTask } = useTasks()
  const { start } = useTracker()
  const navigate = useNavigate()
  const [todayKey] = useState(() => dayKey(Date.now()))
  const [form, setForm] = useState(() => blank(todayKey))
  const [filter, setFilter] = useState('all')
  const [syncing, setSyncing] = useState(null)
  const [syncError, setSyncError] = useState('')
  const [notif, setNotif] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'))

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${todayKey}T00:00`)
    d.setDate(d.getDate() + i)
    const key = dayKey(d)
    return { key, wd: d.toLocaleDateString([], { weekday: 'short' }), day: d.getDate(), count: tasks.filter((t) => t.date === key && !t.done).length }
  })

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    addTask({ ...form, title: form.title.trim() })
    setForm(blank(form.date))
  }

  const sorted = [...tasks]
    .filter((t) => (filter === 'all' ? t.date >= todayKey || !t.done : t.date === filter))
    .sort((a, b) => taskStart(a) - taskStart(b))
  const groups = sorted.reduce((g, t) => ((g[t.date] ||= []).push(t), g), {})

  const pushToCalendar = async (t) => {
    setSyncError('')
    setSyncing(t.id)
    try {
      if (!gcal.getToken()) await gcal.signIn()
      const id = await gcal.createEvent(t)
      updateTask(t.id, { gcalId: id })
    } catch (e) {
      setSyncError(e.message)
    }
    setSyncing(null)
  }

  const importEvent = (ev) => {
    const s = ev.start?.dateTime ? new Date(ev.start.dateTime) : new Date(`${ev.start?.date}T09:00`)
    const e = ev.end?.dateTime ? new Date(ev.end.dateTime) : null
    addTask({
      title: ev.summary || 'Calendar event',
      subject: '',
      date: dayKey(s),
      time: ev.start?.dateTime ? s.toTimeString().slice(0, 5) : '',
      duration: e ? Math.max(5, Math.round((e - s) / 60000)) : 45,
      remind: '10',
      gcalId: ev.id,
    })
  }

  const startStudy = (t) => {
    start('study', t.subject ? `${t.subject} — ${t.title}` : t.title)
    navigate('/app/study', { state: { label: t.title } })
  }

  const askNotif = async () => setNotif(await Notification.requestPermission())

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_1fr]">
      <aside className="space-y-5">
        <form onSubmit={submit} className="card relative space-y-3 p-5">
          <Star className="absolute -left-2 -top-3 w-7 -rotate-12 text-berry" />
          <h2 className="font-display text-3xl text-berry">New study task</h2>
          <input className="input" placeholder="What will you study?" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className="input" placeholder="Subject (optional)" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-bold">Date<input type="date" className="input mt-1" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
            <label className="text-xs font-bold">Time<input type="time" className="input mt-1" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label>
            <label className="text-xs font-bold">Minutes<input type="number" min="5" step="5" className="input mt-1" value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} /></label>
            <label className="text-xs font-bold">Reminder
              <select className="input mt-1" value={form.remind} onChange={(e) => setForm({ ...form, remind: e.target.value })} disabled={!form.time}>
                {REMIND.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
          {!form.time && <p className="text-xs opacity-70">Set a time to get a reminder.</p>}
          <button className="btn w-full">+ Add to schedule</button>
        </form>

        {notif !== 'granted' && notif !== 'unsupported' && (
          <section className="card p-4 text-sm">
            <p className="mb-2">Reminders show inside the app. Allow notifications to also get them when this tab is in the background.</p>
            <button onClick={askNotif} className="btn btn-ghost btn-sm" disabled={notif === 'denied'}>
              {notif === 'denied' ? 'Blocked in browser settings' : '🔔 Allow notifications'}
            </button>
          </section>
        )}

        <CalendarPanel onImport={importEvent} importedIds={new Set(tasks.map((t) => t.gcalId).filter(Boolean))} />
      </aside>

      <section className="space-y-5">
        <div className="card p-4">
          <div className="flex gap-2 overflow-x-auto">
            <button onClick={() => setFilter('all')} className={`shrink-0 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold uppercase ${filter === 'all' ? 'border-berry bg-berry text-cream-50' : 'border-berry/30 text-berry'}`}>
              All<br />upcoming
            </button>
            {week.map((d) => (
              <button key={d.key} onClick={() => setFilter(d.key)} className={`relative w-14 shrink-0 rounded-2xl border-2 py-2 text-center ${filter === d.key ? 'border-berry bg-berry text-cream-50' : 'border-berry/30 text-berry'}`}>
                <div className="text-[10px] font-extrabold uppercase">{d.wd}</div>
                <div className="font-display text-2xl leading-none">{d.day}</div>
                {d.count > 0 && <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-leaf text-[10px] font-bold text-white">{d.count}</span>}
              </button>
            ))}
          </div>
        </div>

        {syncError && <p className="card p-3 text-sm font-semibold text-berry">{syncError}</p>}

        {Object.keys(groups).length === 0 ? (
          <div className="card p-10 text-center">
            <p className="font-display text-3xl text-berry">Nothing planned yet</p>
            <p className="mt-1 text-sm">Add a study task on the left to build your schedule.</p>
          </div>
        ) : (
          Object.entries(groups).map(([date, list]) => (
            <div key={date} className="card p-5">
              <h3 className={`mb-3 font-display text-2xl ${date < todayKey ? 'text-plum/60' : 'text-berry'}`}>
                {date < todayKey ? `Overdue · ${dayLabel(date, todayKey)}` : dayLabel(date, todayKey)}
              </h3>
              <ul className="space-y-2">
                {list.map((t) => (
                  <li key={t.id} className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 border-dashed border-berry/30 p-3 ${t.done ? 'opacity-55' : ''}`}>
                    <input type="checkbox" checked={t.done} onChange={(e) => updateTask(t.id, { done: e.target.checked })} className="h-5 w-5 accent-[var(--color-leaf)]" />
                    <div className="min-w-0 flex-1">
                      <div className={`font-bold ${t.done ? 'line-through' : ''}`}>{t.title}</div>
                      <div className="text-xs opacity-70">
                        {t.time || 'Any time'} · {t.duration} min{t.subject && ` · ${t.subject}`}
                        {t.time && t.remind !== '' && ` · ⏰ ${REMIND.find(([v]) => v === t.remind)?.[1] || ''}`}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {!t.done && <button onClick={() => startStudy(t)} className="btn btn-leaf btn-sm">▶ Study</button>}
                      {gcal.gcalConfigured && (t.gcalId ? (
                        <span className="self-center text-xs font-bold text-leaf">✓ Calendar</span>
                      ) : (
                        <button onClick={() => pushToCalendar(t)} disabled={syncing === t.id} className="btn btn-ghost btn-sm">
                          {syncing === t.id ? '…' : '→ Calendar'}
                        </button>
                      ))}
                      <button onClick={() => removeTask(t.id)} className="px-1 text-berry/60 hover:text-berry" title="Delete task">✕</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  )
}
