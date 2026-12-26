'use client'

import { useEffect } from 'react'

/**
 * Scroll motion for one page. It sits inside the page, not the layout, so it only
 * starts once that page has hydrated.
 * - `data-reveal` plays once when the element scrolls into view.
 * - `data-progress` receives `--p`, 0 to 1, as it travels up the screen.
 * Everything is visible without JavaScript and with reduced motion.
 */
export function Motion() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          ;(entry.target as HTMLElement).dataset.reveal = 'shown'
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    for (const element of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
      if (element.getBoundingClientRect().top < window.innerHeight * 0.88) continue
      element.dataset.reveal = 'waiting'
      observer.observe(element)
    }

    const tracked = [...document.querySelectorAll<HTMLElement>('[data-progress]')]
    const root = document.documentElement
    let last = window.scrollY
    let frame = 0
    const update = () => {
      frame = 0
      const height = window.innerHeight
      for (const element of tracked) {
        const box = element.getBoundingClientRect()
        if (box.bottom < -height || box.top > height * 2) continue
        const progress = (height - box.top) / (height + box.height)
        element.style.setProperty('--p', Math.max(0, Math.min(1, progress)).toFixed(4))
      }
      const y = window.scrollY
      if (Math.abs(y - last) > 6) {
        root.dataset.scroll = y > last && y > 400 ? 'down' : 'up'
        last = y
      }
    }
    const request = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    root.dataset.scroll = 'up'
    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      observer.disconnect()
      root.dataset.scroll = 'up'
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [])

  return null
}
