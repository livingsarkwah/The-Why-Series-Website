'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Media } from '@/lib/supabase/database.types'

type ReaderPage = { id?: string | null; image: Media | null; alt: string; caption?: string | null; contents_label?: string | null }

export function PublicationReader({ title, pages, pdfUrl }: { title: string; pages: ReaderPage[]; pdfUrl?: string | null }) {
  const [page, setPage] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [notice, setNotice] = useState('')
  const readerRef = useRef<HTMLDivElement>(null)
  const touchStart = useRef<number | null>(null)
  const lastPage = Math.max(0, pages.length - 1)
  const previous = useCallback(() => setPage((value) => Math.max(0, value - 1)), [])
  const next = useCallback(() => setPage((value) => Math.min(lastPage, value + 1)), [lastPage])

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') previous()
      if (event.key === 'ArrowRight') next()
      if (event.key === 'Escape' && fullscreen) document.exitFullscreen?.()
    }
    document.addEventListener('keydown', keydown)
    const change = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', change)
    return () => {
      document.removeEventListener('keydown', keydown)
      document.removeEventListener('fullscreenchange', change)
    }
  }, [fullscreen, next, previous])

  async function toggleFullscreen() {
    if (!document.fullscreenElement) await readerRef.current?.requestFullscreen()
    else await document.exitFullscreen()
  }

  async function share() {
    const data = { title, text: `Read ${title} from THE WHY SERIES`, url: window.location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(window.location.href)
        setNotice('Link copied')
        window.setTimeout(() => setNotice(''), 1800)
      }
    } catch {
      setNotice('Sharing cancelled')
    }
  }

  const current = pages[page]
  const second = page > 0 ? pages[page + 1] : undefined
  const pageImage = (item: ReaderPage) => item.image
  if (!current) return <div className="reader-empty">Page artwork has not been uploaded yet.</div>

  return (
    <section className="reader" ref={readerRef} aria-label={`Reader for ${title}`}>
      <div className="reader-top">
        <div><p className="reader-label">THE WHY SERIES / READER</p><h2>{title}</h2></div>
        <div className="reader-actions">
          <button onClick={() => setZoom((value) => Math.max(0.8, value - 0.2))} aria-label="Zoom out">−</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((value) => Math.min(2, value + 0.2))} aria-label="Zoom in">+</button>
          <button onClick={toggleFullscreen}>{fullscreen ? 'Exit full screen' : 'Full screen'}</button>
          <button onClick={share}>Share</button>
          {pdfUrl && <a href={pdfUrl} download>PDF</a>}
        </div>
      </div>
      <div
        className="reader-stage"
        onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return
          const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current
          if (delta > 45) previous()
          if (delta < -45) next()
          touchStart.current = null
        }}
      >
        <button className="page-corner previous" onClick={previous} disabled={page === 0} aria-label="Previous page" />
        <div className={page === 0 ? 'spread cover-only' : 'spread'} style={{ '--reader-zoom': zoom } as React.CSSProperties}>
          {[current, second].filter(Boolean).map((item) => {
            const media = pageImage(item!)
            return media?.url ? (
              <figure className="reader-page" key={item!.id ?? item!.alt}>
                <Image src={media.url} alt={item!.alt} fill unoptimized sizes="(max-width: 800px) 90vw, 42vw" priority />
                {item!.caption && <figcaption>{item!.caption}</figcaption>}
              </figure>
            ) : null
          })}
        </div>
        <button className="page-corner next" onClick={next} disabled={page >= lastPage} aria-label="Next page" />
      </div>
      <div className="reader-bottom">
        <button onClick={previous} disabled={page === 0}>← Previous</button>
        <label>Page <select value={page} onChange={(event) => setPage(Number(event.target.value))}>{pages.map((_, index) => <option value={index} key={index}>{index + 1}</option>)}</select> / {pages.length}</label>
        <button onClick={next} disabled={page >= lastPage}>Next →</button>
      </div>
      <div className="reader-thumbnails" aria-label="Page thumbnails">
        {pages.map((item, index) => {
          const media = pageImage(item)
          return <button className={index === page ? 'active' : ''} key={item.id ?? index} onClick={() => setPage(index)} aria-label={`Go to page ${index + 1}`}><span>{index + 1}</span>{media?.url && <Image src={media.url} alt="" fill unoptimized sizes="80px" />}</button>
        })}
      </div>
      <details className="reader-contents">
        <summary>Table of contents</summary>
        {pages.map((item, index) => <button key={item.id ?? index} onClick={() => setPage(index)}>{String(index + 1).padStart(2, '0')} {item.contents_label || `Page ${index + 1}`}</button>)}
      </details>
      {notice && <p className="reader-notice" role="status">{notice}</p>}
    </section>
  )
}
