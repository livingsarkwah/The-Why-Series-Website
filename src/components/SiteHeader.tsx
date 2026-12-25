'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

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
      <Link href="/" className="brand" aria-label="The Why Series home" onClick={() => setOpen(false)}>
        <Image className="brand-logo" src="/brand-assets/logo-horizontal-green.svg" alt="The Why Series" width={548} height={234} priority />
      </Link>
      <button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="site-nav">
        <span>{open ? 'Close' : 'Menu'}</span>
        <i aria-hidden="true" />
      </button>
      <nav id="site-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Primary navigation">
        {links.map(([label, href]) => (
          <Link
            key={href}
            href={href}
            className={pathname === href || (href !== '/' && pathname.startsWith(href)) ? 'active' : ''}
            onClick={() => setOpen(false)}
          >
            {label}
          </Link>
        ))}
        <Link href="/explore#ask" className="nav-ask" onClick={() => setOpen(false)}>Ask a question</Link>
      </nav>
    </header>
  )
}
