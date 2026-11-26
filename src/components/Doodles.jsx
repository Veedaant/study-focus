// Hand-drawn style doodles. They use currentColor, so set color with text-* classes.

export function Star({ className = '', style }) {
  return (
    <svg viewBox="0 0 24 24" className={`crayon ${className}`} style={style} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 1.8l3 6.6 7.2.7-5.4 4.8 1.6 7.1L12 17.3 5.6 21l1.6-7.1L1.8 9.1 9 8.4z"
      />
    </svg>
  )
}

export function Heart({ className = '', style }) {
  return (
    <svg viewBox="0 0 24 24" className={`crayon ${className}`} style={style} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 21.2s-7.8-4.7-9.8-9.6C.7 7.8 3 4.2 6.8 4.2c2.2 0 3.8 1.3 5.2 3.1 1.4-1.8 3-3.1 5.2-3.1 3.8 0 6.1 3.6 4.6 7.4-2 4.9-9.8 9.6-9.8 9.6z"
      />
    </svg>
  )
}

export function Sparkle({ className = '', style }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true">
      <path d="M12 3v18M3 12h18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function Strawberry({ className = '', style }) {
  return (
    <svg viewBox="0 0 64 64" className={`crayon ${className}`} style={style} aria-hidden="true">
      <path d="M32 59C17.5 55 7.5 41 9.6 28.6 11.2 20 19 17 32 17s20.8 3 22.4 11.6C56.5 41 46.5 55 32 59z" fill="var(--color-berry)" />
      <path d="M32 23l-8-10.5 10.4 3.4L37 5.5l2.4 10.6 10.6-3.4L42 23z" fill="var(--color-leaf)" />
      <g fill="var(--color-berry-100)">
        <ellipse cx="20" cy="31" rx="1.7" ry="2.5" />
        <ellipse cx="32" cy="29" rx="1.7" ry="2.5" />
        <ellipse cx="44" cy="31" rx="1.7" ry="2.5" />
        <ellipse cx="26" cy="40" rx="1.7" ry="2.5" />
        <ellipse cx="38" cy="40" rx="1.7" ry="2.5" />
        <ellipse cx="20" cy="45" rx="1.5" ry="2.2" />
        <ellipse cx="44" cy="45" rx="1.5" ry="2.2" />
        <ellipse cx="32" cy="50" rx="1.7" ry="2.5" />
      </g>
    </svg>
  )
}

// Defines the #crayon filter used by the .crayon class. Render once.
export function CrayonFilter() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="crayon">
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feComponentTransfer in="noise" result="grain">
          <feFuncA type="discrete" tableValues="1 1 1 0.55 1 1" />
        </feComponentTransfer>
        <feComposite in="d" in2="grain" operator="in" />
      </filter>
    </svg>
  )
}

// A scatter of stars/sparkles for decorating a section.
export function DoodleScatter({ dense = false }) {
  const items = [
    ['star', 'left-[6%] top-[12%] w-6', -12],
    ['sparkle', 'left-[14%] top-[30%] w-5', 0],
    ['star', 'right-[8%] top-[18%] w-8', 14],
    ['sparkle', 'right-[18%] top-[8%] w-4', 0],
    ['star', 'left-[10%] bottom-[14%] w-5', 20],
    ['sparkle', 'right-[12%] bottom-[20%] w-6', 0],
  ]
  if (dense)
    items.push(['star', 'left-[45%] top-[4%] w-4', 8], ['sparkle', 'left-[30%] bottom-[6%] w-5', 0], ['star', 'right-[30%] bottom-[8%] w-5', -18])
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map(([kind, pos, r], i) => {
        const C = kind === 'star' ? Star : Sparkle
        return (
          <C
            key={i}
            className={`floaty absolute text-berry ${kind === 'sparkle' ? 'opacity-60' : 'opacity-90'} ${pos}`}
            style={{ '--r': `${r}deg`, animationDelay: `${i * 0.45}s` }}
          />
        )
      })}
    </div>
  )
}
