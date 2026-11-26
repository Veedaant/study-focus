import { Heart } from './Doodles.jsx'

export default function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-2 pb-28 pt-6 font-display text-xl text-berry">
      <span>made with</span>
      <Heart className="floaty inline-block w-5 text-berry" />
      <span>by</span>
      <a
        href="https://github.com/Veedaant"
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-wavy decoration-2 underline-offset-4 transition hover:text-leaf"
      >
        Veedaant
      </a>
    </footer>
  )
}
