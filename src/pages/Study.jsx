import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { fmt, useTracker } from '../store.jsx'
import TimerButtons from '../components/TimerButtons.jsx'
import { Star, Strawberry } from '../components/Doodles.jsx'

export default function Study() {
  const { active, paused, pauseReason, chatgptMode, setChatgptMode } = useTracker()
  const location = useLocation()
  const [pdfUrl, setPdfUrl] = useState(null)
  const [pdfName, setPdfName] = useState('')
  const [label, setLabel] = useState(location.state?.label || '')

  useEffect(() => () => pdfUrl && URL.revokeObjectURL(pdfUrl), [pdfUrl])

  const onFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setPdfUrl(URL.createObjectURL(f))
    setPdfName(f.name)
    if (!label) setLabel(f.name.replace(/\.pdf$/i, ''))
  }

  const studying = active?.kind === 'study'

  const openChatGPT = () => {
    // ChatGPT blocks being embedded in other sites, so it opens in a side window.
    window.open('https://chatgpt.com/', 'chatgpt-study', 'width=520,height=800,left=40,top=40')
    setChatgptMode(true)
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[330px_1fr]">
      <aside className="space-y-5">
        <section className="card relative p-5 text-center">
          <Star className="absolute -right-2 -top-3 w-7 rotate-12 text-berry" />
          <div className="label">Study timer</div>
          <div className={`crayon my-3 font-display text-6xl tabular-nums ${studying && paused ? 'text-berry-200' : 'text-berry'}`}>
            {fmt(studying ? active.seconds : 0)}
          </div>
          {studying && paused && (
            <p className="mb-3 text-sm font-semibold text-berry">
              {pauseReason === 'tab' ? 'Paused — you left this tab 👀' : 'Paused — take a breather ☕'}
            </p>
          )}
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Subject / topic (optional)"
            disabled={studying}
            className="input mb-3"
          />
          <TimerButtons kind="study" label={label} startText="Start studying" />
          {active && !studying && <p className="mt-2 text-xs">Starting will end your current off-time session.</p>}
          <p className="mt-3 text-xs leading-relaxed opacity-80">
            Pauses automatically when you switch tabs or minimise the window.
          </p>
        </section>

        <section className="card space-y-3 p-5">
          <div className="label">Open a PDF</div>
          <label className="btn btn-ghost w-full">
            📄 Choose PDF
            <input type="file" accept="application/pdf" onChange={onFile} className="hidden" />
          </label>
          <p className="text-xs opacity-80">The file stays on your computer — it's only shown on this page.</p>
        </section>

        <section className="card space-y-3 p-5">
          <div className="label">Study with ChatGPT</div>
          <button onClick={openChatGPT} className="btn btn-leaf w-full">💬 Open ChatGPT window</button>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={chatgptMode}
              onChange={(e) => setChatgptMode(e.target.checked)}
              className="mt-1 accent-[var(--color-berry)]"
            />
            <span>Keep the timer running while I use ChatGPT in another tab/window</span>
          </label>
        </section>
      </aside>

      <section className="card min-h-[75vh] overflow-hidden p-0">
        {pdfUrl ? (
          <div className="flex h-full flex-col">
            <div className="truncate border-b-2 border-berry/30 px-4 py-2 text-sm font-bold text-berry">{pdfName}</div>
            <iframe title="PDF viewer" src={pdfUrl} className="h-[78vh] w-full flex-1 bg-white" />
          </div>
        ) : (
          <div className="flex h-full min-h-[75vh] flex-col items-center justify-center gap-3 p-6 text-center">
            <Strawberry className="w-20" />
            <p className="font-display text-3xl text-berry">Pick a PDF to start reading</p>
            <p className="text-sm opacity-80">It opens right here, next to your timer.</p>
          </div>
        )}
      </section>
    </div>
  )
}
