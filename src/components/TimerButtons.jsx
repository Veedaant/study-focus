import { useTracker } from '../store.jsx'

// Start / Pause / Resume / Stop controls for a timer of the given kind.
export default function TimerButtons({ kind, label = '', startText = 'Start', stopText = 'Stop & save', small = false }) {
  const { active, start, stop, pause, resume } = useTracker()
  const mine = active?.kind === kind
  const sz = small ? 'btn-sm' : ''

  if (!mine)
    return (
      <button onClick={() => start(kind, label)} className={`btn ${kind === 'study' ? 'btn-leaf' : ''} ${sz}`}>
        ▶ {startText}
      </button>
    )

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {active.manualPaused ? (
        <button onClick={resume} className={`btn btn-leaf ${sz}`}>▶ Resume</button>
      ) : (
        <button onClick={pause} className={`btn btn-ghost ${sz}`}>❚❚ Pause</button>
      )}
      <button onClick={stop} className={`btn ${sz}`}>■ {stopText}</button>
    </div>
  )
}
