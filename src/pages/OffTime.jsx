import { useState } from 'react'
import { fmt, fmtShort, dayKey, useTracker } from '../store.jsx'
import TimerButtons from '../components/TimerButtons.jsx'

const APPS = ['Instagram', 'YouTube', 'Reels / Shorts', 'Other']

export default function OffTime() {
  const { active, addManual, sessions, deleteSession } = useTracker()
  const [app, setApp] = useState(APPS[0])
  const [mins, setMins] = useState('')
  const running = active?.kind === 'off'

  const [today] = useState(() => dayKey(Date.now()))
  const offToday = sessions.filter((s) => s.kind === 'off' && dayKey(s.startedAt) === today)
  const total = offToday.reduce((a, s) => a + s.seconds, 0)

  const add = (e) => {
    e.preventDefault()
    const m = parseFloat(mins)
    if (!m || m <= 0) return
    addManual('off', Math.round(m * 60), app)
    setMins('')
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <section className="card p-6 text-center">
        <div className="label">Off-time timer</div>
        <div className={`crayon my-3 font-display text-6xl tabular-nums ${running && active.manualPaused ? 'text-berry-200' : 'text-berry'}`}>
          {fmt(running ? active.seconds : 0)}
        </div>
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {APPS.map((a) => (
            <button
              key={a}
              disabled={running}
              onClick={() => setApp(a)}
              className={`rounded-full border-2 px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${
                app === a ? 'border-berry bg-berry text-cream-50' : 'border-berry/40 text-berry'
              } disabled:opacity-60`}
            >
              {a}
            </button>
          ))}
        </div>
        <TimerButtons kind="off" label={app} startText="Start scrolling timer" stopText="I'm done — save" />
        <p className="mx-auto mt-4 max-w-md text-xs leading-relaxed opacity-80">
          Press start before you open Instagram — this timer keeps running while you're in other tabs or apps.
          Come back and press save when you stop.
        </p>
      </section>

      <section className="card p-5">
        <div className="label mb-3">Forgot to start it? Add time manually</div>
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <input
            type="number"
            min="1"
            step="any"
            value={mins}
            onChange={(e) => setMins(e.target.value)}
            placeholder="Minutes"
            className="input !w-32"
          />
          <button className="btn">+ Add ({app})</button>
        </form>
      </section>

      <section className="card p-5">
        <div className="mb-3 flex items-baseline justify-between">
          <div className="label">Today's off time</div>
          <span className="font-display text-2xl text-berry">{fmtShort(total)}</span>
        </div>
        {offToday.length === 0 ? (
          <p className="text-sm">Nothing logged today. Nice. 🌱</p>
        ) : (
          <ul className="divide-y-2 divide-dashed divide-berry/20">
            {[...offToday].reverse().map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <b>{s.label || 'Off time'}</b>{' '}
                  <span className="opacity-60">
                    {new Date(s.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
  )
}
