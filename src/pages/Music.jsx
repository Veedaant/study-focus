import { useState } from 'react'
import { PLAYLISTS, parseSpotify, useMusic } from '../music.jsx'
import { Heart } from '../components/Doodles.jsx'

export default function Music() {
  const { current, setCurrent } = useMusic()
  const [link, setLink] = useState('')
  const [err, setErr] = useState('')

  const playLink = (e) => {
    e.preventDefault()
    const id = parseSpotify(link)
    if (!id) return setErr('That doesn’t look like a Spotify link. Copy it from Share → Copy link.')
    setErr('')
    setCurrent({ id, name: 'Your pick', emoji: '💖' })
    setLink('')
  }

  return (
    <div className="space-y-5">
      <section className="card relative p-6">
        <Heart className="absolute -right-3 -top-4 w-12 rotate-12 text-berry" />
        <h2 className="crayon font-display text-4xl text-berry">Study beats</h2>
        <p className="mt-1 max-w-2xl text-sm">
          Pick a playlist — it plays in the little player at the bottom-right and keeps going while you switch between
          Study, Planner and the rest. Log in to Spotify in this browser for full songs; otherwise Spotify plays 30-second previews.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PLAYLISTS.map((p, i) => {
          const on = current?.id === p.id
          return (
            <button
              key={p.id}
              onClick={() => setCurrent(p)}
              className={`card p-5 text-left transition hover:-translate-y-0.5 ${on ? '!bg-berry !text-cream-50' : ''}`}
              style={{ rotate: `${[-0.8, 0.5, -0.3, 0.7, -0.6, 0.4][i]}deg` }}
            >
              <div className="text-4xl">{p.emoji}</div>
              <div className={`mt-2 font-display text-2xl ${on ? '' : 'text-berry'}`}>{p.name}</div>
              <div className="text-sm opacity-80">{p.vibe}</div>
              <div className={`mt-3 text-xs font-extrabold uppercase tracking-widest ${on ? '' : 'text-berry'}`}>
                {on ? '♪ Now playing' : '▶ Play'}
              </div>
            </button>
          )
        })}
      </div>

      <form onSubmit={playLink} className="card space-y-3 p-5">
        <div className="label">Play your own Spotify playlist, album or song</div>
        <div className="flex flex-wrap gap-2">
          <input
            className="input flex-1"
            style={{ minWidth: 220 }}
            placeholder="https://open.spotify.com/playlist/…"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <button className="btn">▶ Play</button>
        </div>
        {err && <p className="text-sm font-semibold text-berry">{err}</p>}
      </form>
    </div>
  )
}
