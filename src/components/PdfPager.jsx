import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

// Renders one page of a PDF to a canvas; the parent controls the page number,
// which lets a study room keep everyone on the same page.
export default function PdfPager({ file, page, onPages }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const [doc, setDoc] = useState(null)
  const [width, setWidth] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let loaded
    setDoc(null)
    setError('')
    file
      .arrayBuffer()
      .then((buf) => pdfjs.getDocument({ data: buf }).promise)
      .then((d) => {
        loaded = d
        if (cancelled) return d.destroy()
        setDoc(d)
        onPages?.(d.numPages)
      })
      .catch(() => !cancelled && setError('Could not open this PDF.'))
    return () => {
      cancelled = true
      loaded?.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!doc || !width) return
    let task
    let cancelled = false
    doc.getPage(Math.min(Math.max(1, page), doc.numPages)).then((p) => {
      if (cancelled) return
      const base = p.getViewport({ scale: 1 })
      const scale = width / base.width
      const dpr = window.devicePixelRatio || 1
      const vp = p.getViewport({ scale: scale * dpr })
      const canvas = canvasRef.current
      canvas.width = vp.width
      canvas.height = vp.height
      canvas.style.width = `${width}px`
      canvas.style.height = `${vp.height / dpr}px`
      task = p.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: vp })
      task.promise.catch(() => {})
    })
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [doc, page, width])

  return (
    <div ref={wrapRef} className="w-full">
      {error ? <p className="p-6 text-center text-berry">{error}</p> : <canvas ref={canvasRef} className="block bg-white" />}
    </div>
  )
}
