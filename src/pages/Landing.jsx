import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useMusic } from '../music.jsx'
import { DoodleScatter, Heart, Sparkle, Star, Strawberry } from '../components/Doodles.jsx'

const features = [
  ['Read & focus', 'Open your PDF right here. The timer pauses itself when you wander off to another tab.'],
  ['Count the scroll', 'Log Instagram time honestly so you can see where the hours went.'],
  ['Plan it', 'Tasks, reminders and a study schedule that syncs with Google Calendar.'],
  ['Study beats', 'Spotify focus playlists that keep playing as you move around.'],
  ['Study together', 'Invite friends to a room: same PDF page, live timers, little chat.'],
  ['See progress', 'A cosy dashboard of study vs scroll time across the week.'],
]

export default function Landing() {
  const { ready, started, play } = useMusic()

  // Browsers only allow sound after you interact with the page,
  // so the song starts on your first click or key press here.
  useEffect(() => {
    if (!ready || started) return
    const start = (e) => {
      if (e.target.closest?.('button')) return // let the player's own button handle itself
      play()
    }
    window.addEventListener('pointerdown', start, { once: true })
    window.addEventListener('keydown', start, { once: true })
    return () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
    }
  }, [ready, started, play])

  return (
    <div className="page-enter min-h-screen">
      <section className="relative mx-auto flex min-h-[88vh] max-w-5xl flex-col items-center justify-center px-4 py-16 text-center">
        <DoodleScatter dense />
        <div className="label mb-6">Introducing</div>

        <div className="relative">
          <Heart className="floaty absolute -right-6 -top-14 w-16 text-berry sm:-right-10 sm:w-24" style={{ '--r': '12deg' }} />
          <Heart className="floaty absolute -top-4 right-10 w-10 text-berry sm:right-16 sm:w-14" style={{ '--r': '-8deg', animationDelay: '1s' }} />
          <Strawberry className="floaty absolute -left-10 bottom-0 w-16 sm:-left-24 sm:w-24" style={{ '--r': '-10deg', animationDelay: '.5s' }} />
          <h1 className="crayon font-display text-7xl leading-[0.9] text-berry sm:text-9xl">
            Study
            <br />
            Focus
          </h1>
        </div>

        <p className="mt-10 max-w-md text-sm font-extrabold uppercase leading-relaxed tracking-[0.14em] text-berry">
          A cute little study space
          <br />
          timer · planner · music · friends
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/app/study" className="btn px-7 py-3 text-base">Start studying →</Link>
          <Link to="/app/room" className="btn btn-ghost px-7 py-3 text-base">Study with friends</Link>
        </div>
      </section>

      <section className="relative mx-auto max-w-5xl px-4 pb-20">
        <div className="mb-8 flex items-center justify-center gap-3">
          <Star className="w-5 text-berry" />
          <h2 className="crayon font-display text-4xl text-berry">What's inside</h2>
          <Star className="w-5 text-berry" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([title, text], i) => (
            <div
              key={title}
              className={`card group relative cursor-default overflow-hidden p-6 transition duration-200 hover:-translate-y-1 hover:!shadow-[5px_6px_0_var(--color-plum)] ${
                i % 2 ? 'hover:!bg-leaf hover:!border-leaf' : 'hover:!bg-berry'
              }`}
              style={{ rotate: `${[-1, 0.6, -0.4, 0.8, -0.8, 0.4][i]}deg` }}
            >
              <Star className="absolute right-4 top-4 w-6 text-berry/30 transition duration-300 group-hover:rotate-45 group-hover:scale-125 group-hover:text-cream-50" />
              <div className="label transition group-hover:!text-cream-50/80">0{i + 1}</div>
              <h3 className="mt-1 font-display text-3xl text-berry transition group-hover:text-cream-50">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed transition group-hover:text-cream-50">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex items-center justify-center gap-2 pb-10 text-xs font-extrabold uppercase tracking-[0.14em] text-berry">
        <Sparkle className="w-4" /> Made for focused days <Sparkle className="w-4" />
      </footer>
    </div>
  )
}
