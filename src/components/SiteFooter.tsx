'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function SiteFooter() {
  const pathname = usePathname()
  if (pathname.startsWith('/editor')) return null

  return (
    <footer className="site-footer tws-inverse tws-textured">
      <div className="wrap">
        <div className="footer-main">
          <div>
            <Link href="/" className="site-logo" aria-label="The Why Series home">
              <Image src="/brand/logos/primary-horizontal-paper-gold.svg" alt="" width={548} height={234} loading="eager" />
            </Link>
            <p className="tws-statement">Understanding Islam, one question at a time.</p>
          </div>
          <nav aria-label="Footer navigation">
            <ul className="footer-links">
              <li><Link href="/explore">Explore questions</Link></li>
              <li><Link href="/publications">Publications</Link></li>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/explore#ask">Ask a question</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </nav>
        </div>
        <div className="footer-base">
          <p>© THE WHY SERIES</p>
          <p>Questions are not answers. Only reviewed publications represent completed editorial work.</p>
        </div>
      </div>
    </footer>
  )
}
