'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { SiteLogo } from '@/components/SiteLogo'

const links = [
  ['Home', '/'],
  ['Explore', '/explore'],
  ['Publications', '/publications'],
  ['About', '/about'],
  ['Contact', '/contact'],
] as const

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  if (pathname.startsWith('/editor')) return null

  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="site-logo" aria-label="The Why Series home" onClick={() => setOpen(false)}>
          <SiteLogo />
        </Link>
        <button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="site-nav">
          {open ? 'Close' : 'Menu'}
        </button>
        <nav id="site-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Primary navigation">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href || (href !== '/' && pathname.startsWith(href)) ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
          <Link href="/explore#ask" className="tws-button" onClick={() => setOpen(false)}>Ask a question</Link>
        </nav>
      </div>
    </header>
  )
}
