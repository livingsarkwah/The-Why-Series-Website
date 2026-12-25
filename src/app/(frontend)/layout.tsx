import React from 'react'
import type { Metadata } from 'next'
import './styles.css'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'

const defaultTitle = 'THE WHY SERIES'
const title = defaultTitle
const description = 'Understanding Islam, one question at a time.'
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  icons: {
    icon: [{ url: '/brand-assets/icon-emblem.svg', type: 'image/svg+xml' }, { url: '/brand-assets/icon-emblem-512.png', type: 'image/png', sizes: '512x512' }],
    apple: '/brand-assets/apple-touch-icon.png',
  },
  openGraph: {
    title,
    description,
    images: [{ url: '/brand-assets/og-image.png', width: 1200, height: 630, alt: 'The Why Series' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/brand-assets/og-image.png'] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div id="root" tabIndex={-1}>
          <SiteHeader />
          {children}
          <SiteFooter />
        </div>
      </body>
    </html>
  )
}
