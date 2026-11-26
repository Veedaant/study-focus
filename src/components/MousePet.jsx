import { useEffect, useRef, useState } from 'react'

const SIZE = 44
const SLEEP_AFTER = 7000
const DELAY = 600 // ms the pet lags behind the cursor before chasing

// A little strawberry that chases the mouse, sits when it catches up,
// and dozes off if the mouse stays still. Desktop (fine pointer) only.
export default function MousePet() {
  const wrapRef = useRef(null)
  const [mode, setMode] = useState('idle') // run | idle | sleep
  const [dir, setDir] = useState(1)
  const [enabled] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches,
  )

  useEffect(() => {
    if (!enabled) return
    const pos = { x: window.innerWidth - 120, y: window.innerHeight - 140 }
    let mouse = null
    let lastMove = performance.now()
    let curMode = 'idle'
    let curDir = 1
    let raf
    let last = performance.now()

    // Recent cursor positions; the pet heads for where the cursor was DELAY ms ago.
    const trail = []
    const onMove = (e) => {
      lastMove = performance.now()
      trail.push({ t: lastMove, x: e.clientX, y: e.clientY })
      if (trail.length > 120) trail.splice(0, trail.length - 120)
    }

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1) // seconds, frame-rate independent
      last = now
      let next = curMode
      while (trail.length && now - trail[0].t >= DELAY) mouse = trail.shift()
      if (mouse) {
        // sit just below-right of the cursor
        const tx = mouse.x + 14
        const ty = mouse.y + 16
        const dx = tx - pos.x
        const dy = ty - pos.y
        const dist = Math.hypot(dx, dy)
        if (dist > 26) {
          const speed = Math.min(Math.max(dist * 0.8, 45), 110) // px per second — a slow stroll
          const step = Math.min(dist, speed * dt)
          pos.x += (dx / dist) * step
          pos.y += (dy / dist) * step
          next = 'run'
          const d = dx < 0 ? -1 : 1
          if (Math.abs(dx) > 4 && d !== curDir) {
            curDir = d
            setDir(d)
          }
        } else {
          next = now - lastMove > SLEEP_AFTER ? 'sleep' : 'idle'
        }
      }
      if (next !== curMode) {
        curMode = next
        setMode(next)
      }
      const el = wrapRef.current
      if (el) el.style.transform = `translate(${pos.x - SIZE / 2}px, ${pos.y - SIZE / 2}px)`
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [enabled])

  if (!enabled) return null

  const sleeping = mode === 'sleep'
  return (
    <div ref={wrapRef} className="pointer-events-none fixed left-0 top-0 z-40" style={{ width: SIZE, height: SIZE }} aria-hidden="true">
      {sleeping && <span className="pet-zzz absolute -right-2 -top-3 font-display text-sm text-berry">z z</span>}
      <svg
        viewBox="0 0 44 44"
        width={SIZE}
        height={SIZE}
        className={mode === 'run' ? 'pet-run' : sleeping ? 'pet-sleep' : 'pet-idle'}
        style={{ scale: `${dir} 1` }}
      >
        {/* feet */}
        <g fill="var(--color-plum)">
          <ellipse className="pet-foot-l" cx="16" cy="40.5" rx="3.4" ry="2" />
          <ellipse className="pet-foot-r" cx="28" cy="40.5" rx="3.4" ry="2" />
        </g>
        {/* body */}
        <path d="M22 40C12.5 37.5 6 28.5 7.4 20.4 8.4 14.8 13.6 12.8 22 12.8s13.6 2 14.6 7.6C38 28.5 31.5 37.5 22 40z" fill="var(--color-berry)" stroke="var(--color-berry-600)" strokeWidth="1" />
        {/* leaves */}
        <path d="M22 16.5l-6-7 7.2 2.4L25 5l1.6 7.3 7-2.4-5.4 6.6z" fill="var(--color-leaf)" />
        {/* seeds */}
        <g fill="var(--color-berry-100)" opacity="0.85">
          <ellipse cx="13" cy="21" rx="0.9" ry="1.3" />
          <ellipse cx="31" cy="21" rx="0.9" ry="1.3" />
          <ellipse cx="15" cy="32" rx="0.9" ry="1.3" />
          <ellipse cx="29" cy="32" rx="0.9" ry="1.3" />
          <ellipse cx="22" cy="35.5" rx="0.9" ry="1.3" />
        </g>
        {/* face */}
        {sleeping ? (
          <g stroke="var(--color-plum)" strokeWidth="1.4" strokeLinecap="round" fill="none">
            <path d="M15.5 24.5q2 1.6 4 0" />
            <path d="M24.5 24.5q2 1.6 4 0" />
          </g>
        ) : (
          <g fill="var(--color-plum)" className="pet-eyes">
            <circle cx="18" cy="24" r="2" />
            <circle cx="27" cy="24" r="2" />
            <circle cx="18.7" cy="23.3" r="0.6" fill="#fff" />
            <circle cx="27.7" cy="23.3" r="0.6" fill="#fff" />
          </g>
        )}
        <ellipse cx="14.5" cy="28" rx="2.2" ry="1.3" fill="#f7a1c4" />
        <ellipse cx="30.5" cy="28" rx="2.2" ry="1.3" fill="#f7a1c4" />
        <path d={sleeping ? 'M21 29h3' : 'M20.6 28.4q1.9 1.8 3.8 0'} stroke="var(--color-plum)" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  )
}
