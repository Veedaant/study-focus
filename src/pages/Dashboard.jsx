import { useState } from 'react'
import { dayKey, fmtShort, useTracker } from '../store.jsx'
import { useTasks } from '../tasks.jsx'
import { Heart } from '../components/Doodles.jsx'

const sum = (list) => list.reduce((a, s) => a + s.seconds, 0)

function Stat({ label, value, tone = 'berry' }) {
  return (
    <div className="card p-5">
      <div className="label !text-plum/70">{label}</div>
      <div className={`crayon mt-1 font-display text-4xl ${tone === 'leaf' ? 'text-leaf' : 'text-berry'}`}>{value}</div>
    </div>
  )
}

export default function Dashboard() {
  const { sessions, clearAll, deleteSession } = useTracker()
  const { tasks } = useTasks()
  const [now] = useState(() => Date.now())

  const todayKey = dayKey(now)
  const today = sessions.filter((s) => dayKey(s.startedAt) === todayKey)
  const studyToday = sum(today.filter((s) => s.kind === 'study'))
  const offToday = sum(today.filter((s) => s.kind === 'off'))
  const tasksToday = tasks.filter((t) => t.date === todayKey)

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (6 - i))
    const key = dayKey(d)
    const list = sessions.filter((s) => dayKey(s.startedAt) === key)
    return {
      key,
      label: d.toLocaleDateString([], { weekday: 'short' }),
      study: sum(list.filter((s) => s.kind === 'study')),
      off: sum(list.filter((s) => s.kind === 'off')),
    }
  })
  const max = Math.max(60, ...days.map((d) => Math.max(d.study, d.off)))
  const weekStudy = days.reduce((a, d) => a + d.study, 0)
  const weekOff = days.reduce((a, d) => a + d.off, 0)
  const focusPct = weekStudy + weekOff ? Math.round((weekStudy / (weekStudy + weekOff)) * 100) : 0

  const bySubject = {}
  sessions
    .filter((s) => s.kind === 'study')
    .forEach((s) => {
      const k = s.label || 'Unlabelled'
      bySubject[k] = (bySubject[k] || 0) + s.seconds
    })
  const subjects = Object.entries(bySubject).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const subjMax = subjects[0]?.[1] || 1

  const recent = [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 12)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Studied today" value={fmtShort(studyToday)} tone="leaf" />
        <Stat label="Off time today" value={fmtShort(offToday)} />
        <Stat label="Studied this week" value={fmtShort(weekStudy)} tone="leaf" />
        <Stat label="Focus ratio · 7d" value={`${focusPct}%`} />
        <Stat label="Tasks done today" value={`${tasksToday.filter((t) => t.done).length}/${tasksToday.length}`} tone="leaf" />
      </div>

      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-3xl text-berry">Last 7 days</h2>
          <div className="flex gap-4 text-xs font-bold uppercase tracking-wider">
            <span><span className="mr-1 inline-block h-3 w-3 rounded-full bg-leaf align-middle" />Study</span>
            <span><span className="mr-1 inline-block h-3 w-3 rounded-full bg-berry align-middle" />Off time</span>
          </div>
        </div>
        <div className="flex h-52 items-end gap-2 sm:gap-4">
          {days.map((d) => (
            <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div className="flex h-full w-full items-end justify-center gap-1">
                <div className="w-1/2 max-w-9 rounded-t-xl bg-leaf" style={{ height: `${(d.study / max) * 100}%` }} title={`Study ${fmtShort(d.study)}`} />
                <div className="w-1/2 max-w-9 rounded-t-xl bg-berry" style={{ height: `${(d.off / max) * 100}%` }} title={`Off ${fmtShort(d.off)}`} />
              </div>
              <div className={`text-xs font-extrabold uppercase ${d.key === todayKey ? 'text-berry' : ''}`}>{d.label}</div>
              <div className="hidden text-[10px] opacity-70 sm:block">{fmtShort(d.study)} / {fmtShort(d.off)}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-display text-3xl text-berry">Time by subject</h2>
          {subjects.length === 0 ? (
            <p className="text-sm">No study sessions yet — go get that first one! <Heart className="inline w-4 text-berry" /></p>
          ) : (
            <ul className="space-y-3">
              {subjects.map(([name, secs]) => (
                <li key={name}>
                  <div className="mb-1 flex justify-between text-sm font-bold">
                    <span className="truncate">{name}</span>
                    <span>{fmtShort(secs)}</span>
                  </div>
                  <div className="h-3 rounded-full bg-berry-100">
                    <div className="h-3 rounded-full bg-leaf" style={{ width: `${(secs / subjMax) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-3xl text-berry">Recent sessions</h2>
            {sessions.length > 0 && (
              <button
                onClick={() => window.confirm('Delete all recorded sessions? This cannot be undone.') && clearAll()}
                className="text-xs font-bold uppercase tracking-wider text-berry/60 hover:text-berry"
              >
                Clear all
              </button>
            )}
          </div>
          {recent.length === 0 ? (
            <p className="text-sm">Nothing recorded yet.</p>
          ) : (
            <ul className="divide-y-2 divide-dashed divide-berry/20">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.kind === 'study' ? 'bg-leaf' : 'bg-berry'}`} />
                    <span className="truncate font-semibold">{s.label || (s.kind === 'study' ? 'Study' : 'Off time')}</span>
                    <span className="shrink-0 text-xs opacity-60">
                      {new Date(s.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 font-bold">
                    {fmtShort(s.seconds)}
                    <button onClick={() => deleteSession(s.id)} className="text-berry/60 hover:text-berry" title="Delete">✕</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
