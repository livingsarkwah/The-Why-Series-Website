'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function SiteFooter() {
  const pathname = usePathname()
  if (pathname.startsWith('/editor')) return null

  return (
    <footer className="site-footer">
      <div className="footer-lead">
        <p className="eyebrow light">The Why Series</p>
        <h2>Understanding Islam,<br /><em>one question at a time.</em></h2>
      </div>
      <div className="footer-links">
        <div>
          <p className="footer-label">Navigate</p>
          <Link href="/explore">Explore questions</Link>
          <Link href="/publications">Publications</Link>
          <Link href="/about">About</Link>
        </div>
        <div>
          <p className="footer-label">Editorial</p>
          <Link href="/explore#ask">Ask a question</Link>
          <Link href="/contact">Contact</Link>
          {/* <Link href="/editor">Editorial studio</Link> */}
        </div>
      </div>
      <div className="footer-base">
        <p>© THE WHY SERIES</p>
        <p>Questions are not answers. Only reviewed publications represent completed editorial work.</p>
      </div>
    </footer>
  )
}
