import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  addDoc, collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc,
} from 'firebase/firestore'
import { db, firebaseConfigured } from '../lib/firebase.js'
import { dayKey, fmt, fmtShort, useTracker } from '../store.jsx'
import TimerButtons from '../components/TimerButtons.jsx'
import PdfPager from '../components/PdfPager.jsx'
import { DoodleScatter, Heart, Star } from '../components/Doodles.jsx'

const NAME_KEY = 'focus-name'
const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')
const STALE_MS = 30000

function myClientId() {
  try {
    let id = sessionStorage.getItem('focus-client-id')
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem('focus-client-id', id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

const getName = () => {
  try {
    return localStorage.getItem(NAME_KEY) || ''
  } catch {
    return ''
  }
}

function UnderMaintenance() {
  return (
    <div className="card mx-auto max-w-xl space-y-3 p-8 text-center">
      <div className="text-5xl">🛠️</div>
      <h2 className="crayon font-display text-4xl text-berry">Study room is under maintenance</h2>
      <p className="text-sm">
        We're tidying things up. Please check back soon. Everything else on the site still works. 🍓
      </p>
    </div>
  )
}

function SetupNeeded() {
  // Visitors on the live site see a friendly message; the setup steps only show while developing.
  if (!import.meta.env.DEV) return <UnderMaintenance />
  return (
    <div className="card mx-auto max-w-2xl space-y-3 p-6">
      <h2 className="crayon font-display text-4xl text-berry">Study room needs Firebase</h2>
      <p className="text-sm">
        Rooms sync between friends through a free Firebase project. Add these to <code className="rounded bg-berry-100 px-1">.env.local</code>{' '}
        and restart <code className="rounded bg-berry-100 px-1">npm run dev</code>:
      </p>
      <pre className="overflow-x-auto rounded-xl bg-plum p-4 text-xs text-cream-50">{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...`}</pre>
      <p className="text-sm">Step-by-step instructions are in <b>SETUP.md</b> in the project folder.</p>
    </div>
  )
}

function Lobby() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [name, setName] = useState(getName)

  const go = (room) => {
    try {
      localStorage.setItem(NAME_KEY, name.trim())
    } catch {
      /* ignore */
    }
    navigate(`/app/room/${room}`)
  }

  return (
    <div className="relative mx-auto max-w-3xl">
      <DoodleScatter />
      <div className="card relative space-y-5 p-8 text-center">
        <div className="label">Study together</div>
        <h2 className="crayon font-display text-5xl text-berry">Invite a friend</h2>
        <p className="mx-auto max-w-md text-sm">
          Start a room and share the link. Everyone sees who's studying, their live timers, and you can all follow the same PDF page.
        </p>
        <input className="input mx-auto max-w-xs text-center" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button className="btn" disabled={!name.trim()} onClick={() => go(newCode())}>✨ Create a room</button>
          <span className="text-xs font-bold uppercase opacity-60">or</span>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const c = code.trim().toLowerCase().split('/').pop()
              if (c && name.trim()) go(c)
            }}
            className="flex gap-2"
          >
            <input className="input !w-36" placeholder="Room code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn btn-ghost" disabled={!name.trim() || !code.trim()}>Join</button>
          </form>
        </div>
      </div>
    </div>
  )
}

function RoomView({ roomId }) {
  const navigate = useNavigate()
  const me = useMemo(myClientId, [])
  const [name, setName] = useState(getName)
  const { active, counting, sessions } = useTracker()

  const [members, setMembers] = useState([])
  const [room, setRoom] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [numPages, setNumPages] = useState(0)
  const [page, setPage] = useState(1)
  const [follow, setFollow] = useState(true)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(() => Date.now())

  const roomRef = useMemo(() => doc(db, 'rooms', roomId), [roomId])
  const memberRef = useMemo(() => doc(db, 'rooms', roomId, 'members', me), [roomId, me])

  // Today's study total + the running session.
  const todayKey = dayKey(now)
  const studiedToday =
    sessions.filter((s) => s.kind === 'study' && dayKey(s.startedAt) === todayKey).reduce((a, s) => a + s.seconds, 0) +
    (active?.kind === 'study' ? active.seconds : 0)
  const status = active?.kind === 'study' ? (counting ? 'studying' : 'paused') : active?.kind === 'off' ? 'on a break' : 'idle'

  const latest = useRef({})
  latest.current = { name, status, studiedToday, current: active?.kind === 'study' ? active.seconds : 0, label: active?.label || '' }

  // Presence heartbeat
  useEffect(() => {
    const beat = () =>
      setDoc(memberRef, { ...latest.current, lastSeen: serverTimestamp() }, { merge: true }).catch((e) => setError(e.message))
    setDoc(roomRef, { lastActive: serverTimestamp() }, { merge: true }).catch((e) => setError(e.message))
    beat()
    const id = setInterval(() => {
      beat()
      setNow(Date.now())
    }, 10000)
    const leave = () => deleteDoc(memberRef).catch(() => {})
    window.addEventListener('pagehide', leave)
    return () => {
      clearInterval(id)
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [memberRef, roomRef])

  // Push status changes right away (not only on the heartbeat)
  useEffect(() => {
    setDoc(memberRef, { status, name, label: latest.current.label, lastSeen: serverTimestamp() }, { merge: true }).catch(() => {})
  }, [status, name, memberRef])

  // Listeners
  useEffect(() => {
    const unsubs = [
      onSnapshot(collection(db, 'rooms', roomId, 'members'), (snap) =>
        setMembers(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))),
      (e) => setError(e.message)),
      onSnapshot(roomRef, (snap) => setRoom(snap.data() || {}), (e) => setError(e.message)),
      onSnapshot(
        query(collection(db, 'rooms', roomId, 'messages'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })).reverse()),
        (e) => setError(e.message),
      ),
    ]
    return () => unsubs.forEach((u) => u())
  }, [roomId, roomRef])

  // Follow the room's shared page
  const roomPage = room?.page
  const roomBy = room?.pageBy
  useEffect(() => {
    if (follow && roomPage && roomBy !== me) setPage(roomPage)
  }, [follow, roomPage, roomBy, me])

  const turnPage = (p) => {
    const next = Math.min(Math.max(1, p), numPages || 1)
    setPage(next)
    setDoc(roomRef, { page: next, pageBy: me, pdfName: file?.name || '' }, { merge: true }).catch((e) => setError(e.message))
  }

  const link = `${window.location.origin}/app/room/${roomId}`
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copy this invite link:', link)
    }
  }
  const share = () => navigator.share?.({ title: 'Study with me', text: 'Join my study room 📚', url: link }).catch(() => {})

  const send = (e) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    addDoc(collection(db, 'rooms', roomId, 'messages'), { name: name || 'Friend', by: me, text: t.slice(0, 500), createdAt: serverTimestamp() }).catch((er) =>
      setError(er.message),
    )
    setText('')
  }

  const online = members.filter((m) => m.lastSeen && now - m.lastSeen.toMillis() < STALE_MS)

  if (!name)
    return (
      <form
        className="card mx-auto max-w-sm space-y-3 p-6 text-center"
        onSubmit={(e) => {
          e.preventDefault()
          const n = e.currentTarget.elements.n.value.trim()
          if (!n) return
          try {
            localStorage.setItem(NAME_KEY, n)
          } catch {
            /* ignore */
          }
          setName(n)
        }}
      >
        <h2 className="font-display text-3xl text-berry">What should friends call you?</h2>
        <input name="n" className="input text-center" placeholder="Your name" autoFocus />
        <button className="btn w-full">Join room {roomId}</button>
      </form>
    )

  return (
    <div className="space-y-5">
      <section className="card flex flex-wrap items-center gap-3 p-4">
        <div>
          <div className="label">Study room</div>
          <div className="font-display text-3xl text-berry">#{roomId}</div>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button onClick={copyLink} className="btn btn-sm">{copied ? '✓ Copied!' : '🔗 Copy invite link'}</button>
          {navigator.share && <button onClick={share} className="btn btn-ghost btn-sm">Share…</button>}
          <button onClick={() => navigate('/app/room')} className="btn btn-ghost btn-sm">Leave</button>
        </div>
        {error && <p className="w-full text-sm font-semibold text-berry">⚠ {error}</p>}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <section className="card overflow-hidden p-0">
          <div className="flex flex-wrap items-center gap-2 border-b-2 border-berry/30 px-4 py-3">
            <label className="btn btn-ghost btn-sm">
              📄 {file ? 'Change PDF' : 'Open PDF'}
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
            </label>
            {file && (
              <>
                <button className="btn btn-sm" onClick={() => turnPage(page - 1)} disabled={page <= 1}>‹</button>
                <span className="text-sm font-bold tabular-nums">{page} / {numPages || '…'}</span>
                <button className="btn btn-sm" onClick={() => turnPage(page + 1)} disabled={page >= numPages}>›</button>
              </>
            )}
            <label className="ml-auto flex items-center gap-1.5 text-xs font-bold">
              <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} className="accent-[var(--color-berry)]" />
              Follow the room's page
            </label>
          </div>
          {room?.pdfName && file && room.pdfName !== file.name && (
            <p className="bg-berry-100 px-4 py-2 text-xs">The room is reading <b>{room.pdfName}</b> — open the same file to stay in sync.</p>
          )}
          <div className="max-h-[80vh] overflow-y-auto bg-cream-200/50 p-3">
            {file ? (
              <PdfPager file={file} page={page} onPages={setNumPages} />
            ) : (
              <div className="py-24 text-center">
                <Star className="mx-auto mb-3 w-10 text-berry" />
                <p className="font-display text-3xl text-berry">Read together</p>
                <p className="mx-auto mt-1 max-w-sm text-sm">
                  Everyone opens the same PDF on their own device{room?.pdfName ? ` (${room.pdfName})` : ''}. Page turns sync for anyone following the room.
                </p>
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="card p-5 text-center">
            <div className="label">My timer</div>
            <div className="crayon my-2 font-display text-5xl text-berry tabular-nums">{fmt(active?.kind === 'study' ? active.seconds : 0)}</div>
            <TimerButtons kind="study" label={`Room #${roomId}`} startText="Start studying" small />
          </section>

          <section className="card p-5">
            <div className="label mb-3">In the room · {online.length}</div>
            <ul className="space-y-2">
              {online.map((m) => (
                <li key={m.id} className="flex items-center gap-2 text-sm">
                  <span className={`h-2.5 w-2.5 rounded-full ${m.status === 'studying' ? 'bg-leaf' : m.status === 'idle' ? 'bg-plum/30' : 'bg-berry'}`} />
                  <span className="flex-1 truncate font-bold">{m.name}{m.id === me && ' (you)'}</span>
                  <span className="text-xs opacity-70">{m.status}</span>
                  <span className="text-xs font-bold">{fmtShort(m.studiedToday || 0)}</span>
                </li>
              ))}
            </ul>
            {online.length <= 1 && <p className="mt-3 text-xs opacity-70">Send the invite link to a friend so they can join. <Heart className="inline w-3 text-berry" /></p>}
          </section>

          <section className="card flex h-80 flex-col p-0">
            <div className="label px-5 pt-4">Chat</div>
            <div className="flex-1 space-y-1.5 overflow-y-auto px-5 py-2 text-sm">
              {messages.length === 0 && <p className="text-xs opacity-60">Say hi 👋</p>}
              {messages.map((m) => (
                <p key={m.id} className={m.by === me ? 'text-right' : ''}>
                  <span className={`inline-block max-w-[85%] rounded-2xl px-3 py-1.5 ${m.by === me ? 'bg-berry text-cream-50' : 'bg-berry-100'}`}>
                    {m.by !== me && <b className="mr-1">{m.name}:</b>}
                    {m.text}
                  </span>
                </p>
              ))}
            </div>
            <form onSubmit={send} className="flex gap-2 border-t-2 border-berry/20 p-3">
              <input className="input" placeholder="Message…" value={text} onChange={(e) => setText(e.target.value)} />
              <button className="btn btn-sm">Send</button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default function Room() {
  const { roomId } = useParams()
  if (!firebaseConfigured) return <SetupNeeded />
  if (!roomId) return <Lobby />
  return <RoomView key={roomId} roomId={roomId.toLowerCase()} />
}
