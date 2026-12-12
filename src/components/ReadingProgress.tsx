'use client'

import { useEffect, useState } from 'react'

export function ReadingProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let frame = 0
    const update = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const content = document.getElementById('publication-reader-content')
        if (!content) return
        const start = window.scrollY + content.getBoundingClientRect().top
        const distance = content.offsetHeight - window.innerHeight
        const percent = distance <= 0 ? 100 : ((window.scrollY - start) / distance) * 100
        setProgress(Math.max(0, Math.min(100, Math.round(percent))))
      })
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <div
      className="reading-progress"
      role="progressbar"
      aria-label="Publication reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
    >
      <span style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  )
}
