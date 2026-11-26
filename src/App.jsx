import { lazy, Suspense, useLayoutEffect } from 'react'
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import Study from './pages/Study.jsx'
import OffTime from './pages/OffTime.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Planner from './pages/Planner.jsx'
import Music from './pages/Music.jsx'
import { fmt, useTracker } from './store.jsx'
import { CrayonFilter, Strawberry } from './components/Doodles.jsx'
import Footer from './components/Footer.jsx'

const Room = lazy(() => import('./pages/Room.jsx'))

const tabs = [
  { to: '/app/study', label: 'Study' },
  { to: '/app/off-time', label: 'Off time' },
  { to: '/app/planner', label: 'Planner' },
  { to: '/app/music', label: 'Music' },
  { to: '/app/room', label: 'Study room' },
  { to: '/app/dashboard', label: 'Dashboard' },
]

function TimerPill() {
  const { active, paused, pauseReason, pause, resume, stop } = useTracker()
  if (!active) return null
  const study = active.kind === 'study'
  return (
    <div className={`flex items-center gap-2 rounded-full border-2 px-3 py-1 text-sm font-bold ${study ? 'border-leaf bg-leaf-100' : 'border-berry bg-berry-100'}`}>
      <span className="label !text-plum">{study ? 'Studying' : 'Off time'}</span>
      <span className="font-mono tabular-nums">{fmt(active.seconds)}</span>
      {paused && <span className="text-xs text-berry">{pauseReason === 'tab' ? 'tab away' : 'paused'}</span>}
      <button
        onClick={active.manualPaused ? resume : pause}
        className="grid h-6 w-6 place-items-center rounded-full bg-cream-50 text-xs text-berry ring-2 ring-berry"
        title={active.manualPaused ? 'Resume' : 'Pause'}
      >
        {active.manualPaused ? '▶' : '❚❚'}
      </button>
      <button onClick={stop} className="grid h-6 w-6 place-items-center rounded-full bg-berry text-xs text-cream-50" title="Stop & save">
        ■
      </button>
    </div>
  )
}

// Each new page starts at the top instead of keeping the old scroll position.
function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function AppLayout() {
  const { pathname } = useLocation()
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-1.5">
            <Strawberry className="h-8 w-8" />
            <span className="crayon font-display text-3xl leading-none text-berry">Study Focus</span>
          </Link>
          <div className="ml-auto">
            <TimerPill />
          </div>
          <nav className="-mx-1 flex w-full gap-6 overflow-x-auto px-1 pb-2">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  `relative shrink-0 pb-1 font-display text-2xl leading-none transition ${
                    isActive ? 'text-berry' : 'text-berry/45 hover:text-berry'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {t.label}
                    {isActive && (
                      <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="absolute -bottom-0.5 left-0 h-2 w-full text-berry" aria-hidden="true">
                        <path d="M2 5 Q 12 1 22 5 T 42 5 T 62 5 T 82 5 T 98 4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      </svg>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">
        <Suspense fallback={<p className="p-8 text-center font-display text-2xl text-berry">Loading…</p>}>
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <>
      <CrayonFilter />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Navigate to="study" replace />} />
          <Route path="study" element={<Study />} />
          <Route path="off-time" element={<OffTime />} />
          <Route path="planner" element={<Planner />} />
          <Route path="music" element={<Music />} />
          <Route path="room" element={<Room />} />
          <Route path="room/:roomId" element={<Room />} />
          <Route path="dashboard" element={<Dashboard />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
