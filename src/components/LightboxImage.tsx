'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

export function LightboxImage({ src, alt, caption, className = '' }: { src: string; alt: string; caption?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])

  return (
    <>
      <button className={`lightbox-trigger ${className}`} onClick={() => setOpen(true)} aria-label={`Enlarge image: ${alt}`}>
        <Image src={src} alt={alt} fill sizes="(max-width: 900px) 100vw, 50vw" />
        <span>View image</span>
      </button>
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
          <button ref={closeRef} className="lightbox-close" onClick={() => setOpen(false)}>Close</button>
          <div className="lightbox-content">
            <Image src={src} alt={alt} fill sizes="95vw" />
          </div>
          {caption && <p>{caption}</p>}
        </div>
      )}
    </>
  )
}
