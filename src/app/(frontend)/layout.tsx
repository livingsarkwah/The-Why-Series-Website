import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Amiri, Onest } from 'next/font/google'
import localFont from 'next/font/local'
import './styles.css'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'

const aesthetic = localFont({
  src: './fonts/aesthetic-regular.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
  variable: '--font-aesthetic',
})
const onest = Onest({ subsets: ['latin'], display: 'swap', variable: '--font-onest' })
const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-amiri',
})

const defaultTitle = 'THE WHY SERIES'
const title = defaultTitle
const description = 'Understanding Islam, one question at a time.'
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: '%s · THE WHY SERIES' },
  description,
  manifest: '/site.webmanifest',
  openGraph: {
    title,
    description,
    images: [{ url: '/brand/og-default.jpg', width: 1200, height: 630, alt: 'The Why Series: understanding Islam, one question at a time' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/brand/og-default.jpg'] },
}

export const viewport: Viewport = { themeColor: '#174D3B', colorScheme: 'light dark' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${aesthetic.variable} ${onest.variable} ${amiri.variable}`} data-scroll-behavior="smooth">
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
