import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import MousePet from './components/MousePet.jsx'

const Ctx = createContext(null)
export const useMusic = () => useContext(Ctx)

export const DEFAULT_TRACK = { id: 'track/4sUTagdmyuyAxd7RvbygpQ', name: 'Aruarian Dance', artist: 'Nujabes' }

export const PLAYLISTS = [
  { id: 'playlist/37i9dQZF1DWWQRwui0ExPn', name: 'Lofi Beats', vibe: 'Chill beats to study to', emoji: '🎧' },
  { id: 'playlist/37i9dQZF1DWZeKCadgRdKQ', name: 'Deep Focus', vibe: 'Ambient, no distractions', emoji: '🧠' },
  { id: 'playlist/37i9dQZF1DX4sWSpwq3LiO', name: 'Peaceful Piano', vibe: 'Soft solo piano', emoji: '🎹' },
  { id: 'playlist/37i9dQZF1DWXLeA8Omikj7', name: 'Brain Food', vibe: 'Electronic, upbeat focus', emoji: '🍓' },
  { id: 'playlist/37i9dQZF1DX8NTLI2TtZa6', name: 'Intense Studying', vibe: 'Classical for hard topics', emoji: '📚' },
  { id: 'playlist/37i9dQZF1DX0SM0LYsmbMT', name: 'Jazz Vibes', vibe: 'Mellow jazz & hip-hop', emoji: '🎷' },
]

const KEY = 'focus-music-v2'
const PET_KEY = 'focus-pet-on'
const toUri = (id) => `spotify:${id.replace('/', ':')}`

// Accepts a Spotify URL / URI and returns "type/id", or null.
export function parseSpotify(input) {
  const s = input.trim()
  const m =
    s.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|show|episode|artist)\/([A-Za-z0-9]+)/) ||
    s.match(/^spotify:(playlist|album|track|show|episode|artist):([A-Za-z0-9]+)$/)
  return m ? `${m[1]}/${m[2]}` : null
}

const read = (k, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(k))
    return v ?? fallback
  } catch {
    return fallback
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

// Spotify's iFrame API is loaded once for the whole app.
let apiPromise
function loadSpotifyApi() {
  if (!apiPromise)
    apiPromise = new Promise((resolve) => {
      window.onSpotifyIframeApiReady = resolve
      const s = document.createElement('script')
      s.src = 'https://open.spotify.com/embed/iframe-api/v1'
      s.async = true
      document.body.appendChild(s)
    })
  return apiPromise
}

export function MusicProvider({ children }) {
  const [current, setCurrentState] = useState(() => read(KEY, DEFAULT_TRACK))
  const [isPaused, setIsPaused] = useState(true)
  const [ready, setReady] = useState(false)
  const [started, setStarted] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [petOn, setPetOnState] = useState(() => read(PET_KEY, true))
  const hostRef = useRef(null)
  const ctrlRef = useRef(null)
  const playingRef = useRef(false)
  const autoCleanup = useRef(null)
  const autoTried = useRef(false)
  const firstUri = useRef(toUri(current.id))

  useEffect(() => {
    let cancelled = false
    loadSpotifyApi().then((IFrameAPI) => {
      if (cancelled || ctrlRef.current || !hostRef.current) return
      const el = document.createElement('div')
      hostRef.current.appendChild(el)
      IFrameAPI.createController(el, { uri: firstUri.current, width: '100%', height: 152 }, (c) => {
        ctrlRef.current = c
        c.addListener('ready', () => setReady(true))
        c.addListener('playback_update', (e) => {
          setIsPaused(e.data.isPaused)
          playingRef.current = !e.data.isPaused
          if (!e.data.isPaused) {
            setStarted(true) // e.g. started from inside the Spotify embed
            autoCleanup.current?.() // music is on, stop waiting for a first click
          }
        })
      })
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Auto-start: try right away; browsers usually block sound until the person has
  // interacted, so also start on their first click / tap / key press anywhere.
  // Pressing the player itself means they're in control, so we stop auto-starting.
  useEffect(() => {
    if (!ready || autoTried.current) return
    autoTried.current = true
    const c = ctrlRef.current
    const events = ['pointerdown', 'keydown', 'touchstart']
    const cleanup = () => {
      events.forEach((ev) => window.removeEventListener(ev, onGesture, true))
      autoCleanup.current = null
    }
    function onGesture(e) {
      const onDock = e.target?.closest?.('[data-music-dock]')
      cleanup()
      if (onDock || playingRef.current) return
      c.play()
      setStarted(true)
    }
    autoCleanup.current = cleanup
    events.forEach((ev) => window.addEventListener(ev, onGesture, true))
    c.play()
    return () => cleanup()
  }, [ready])

  const play = useCallback(() => {
    const c = ctrlRef.current
    if (!c) return
    if (started) c.resume()
    else c.play()
    setStarted(true)
  }, [started])

  const pause = useCallback(() => {
    if (!ctrlRef.current) return
    ctrlRef.current.pause()
    setIsPaused(true)
  }, [])
  const toggle = useCallback(() => {
    const c = ctrlRef.current
    if (!c) return
    if (!started) return play()
    c.togglePlay()
    setIsPaused((p) => !p) // optimistic; playback_update corrects it
  }, [started, play])

  const setCurrent = useCallback((item) => {
    const next = item || DEFAULT_TRACK
    setCurrentState(next)
    write(KEY, next)
    const c = ctrlRef.current
    if (!c) return
    c.loadUri(toUri(next.id))
    setTimeout(() => c.play(), 400)
    setStarted(true)
  }, [])

  const setPetOn = (v) => {
    setPetOnState(v)
    write(PET_KEY, v)
  }

  const value = { current, setCurrent, isPaused, ready, started, play, pause, toggle, petOn, setPetOn }

  return (
    <Ctx.Provider value={value}>
      {children}
      <MusicDock hostRef={hostRef} expanded={expanded} setExpanded={setExpanded} />
      {petOn && <MousePet />}
    </Ctx.Provider>
  )
}

function Vinyl({ spinning }) {
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 animate-spin" style={{ animationDuration: '3s', animationPlayState: spinning ? 'running' : 'paused' }} aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="var(--color-plum)" />
      <circle cx="20" cy="20" r="14" fill="none" stroke="#6b3552" strokeWidth="0.8" />
      <circle cx="20" cy="20" r="10" fill="none" stroke="#6b3552" strokeWidth="0.8" />
      <circle cx="20" cy="20" r="7" fill="var(--color-berry)" />
      <path d="M20 15.5l1.3 2.9 3.1.3-2.3 2.1.7 3.1-2.8-1.6-2.8 1.6.7-3.1-2.3-2.1 3.1-.3z" fill="var(--color-cream-50)" />
      <circle cx="20" cy="20" r="1" fill="var(--color-plum)" />
    </svg>
  )
}

// Small corner player, shown on every page. The Spotify embed stays mounted
// (hidden when collapsed) so music keeps playing between pages.
function MusicDock({ hostRef, expanded, setExpanded }) {
  const { current, isPaused, ready, started, toggle, petOn, setPetOn } = useMusic()
  return (
    <div data-music-dock className="fixed bottom-3 right-3 z-30 w-[min(330px,calc(100vw-24px))]">
      <div
        ref={hostRef}
        className={`mb-2 overflow-hidden rounded-2xl border-2 border-berry transition ${
          expanded ? 'opacity-100' : 'pointer-events-none absolute bottom-full right-0 w-full opacity-0'
        }`}
        style={{ height: 152 }}
      />
      <div className="card flex items-center gap-3 !rounded-full py-1.5 pl-2 pr-2">
        <Vinyl spinning={!isPaused} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate font-display text-lg text-berry">{current.name}</div>
          <div className="truncate text-[11px] font-bold uppercase tracking-wider opacity-60">
            {!ready ? 'loading…' : !started ? 'tap play ♪' : current.artist || current.vibe || 'Spotify'}
          </div>
        </div>
        <button
          onClick={toggle}
          disabled={!ready}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-berry text-cream-50 shadow-[2px_2px_0_var(--color-plum)] transition hover:bg-berry-600 active:translate-x-px active:translate-y-px disabled:opacity-50"
          title={isPaused ? 'Play' : 'Pause'}
          aria-label={isPaused ? 'Play' : 'Pause'}
        >
          {isPaused ? (
            <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor"><path d="M7 4.5v15l12-7.5z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1" /><rect x="14" y="4.5" width="4" height="15" rx="1" /></svg>
          )}
        </button>
        <div className="flex shrink-0 flex-col gap-0.5 text-xs text-berry">
          <button onClick={() => setExpanded(!expanded)} title={expanded ? 'Hide Spotify player' : 'Show Spotify player'}>{expanded ? '▾' : '▴'}</button>
          <button onClick={() => setPetOn(!petOn)} title={petOn ? 'Hide mouse pet' : 'Show mouse pet'} className={petOn ? '' : 'opacity-40'}>🐾</button>
        </div>
      </div>
    </div>
  )
}
