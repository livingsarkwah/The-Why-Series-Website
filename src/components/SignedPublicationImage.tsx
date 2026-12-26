'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

function assetKey(src: string | null) {
  if (!src) return ''
  try {
    return new URL(src, 'https://publication-assets.invalid').pathname
  } catch {
    return src
  }
}

export function SignedPublicationImage({
  src,
  alt,
  sizes = '(max-width: 800px) 90vw, 45vw',
  priority = false,
  cover = false,
}: {
  src: string | null
  alt: string
  sizes?: string
  priority?: boolean
  /** Publication covers fall back to the book logo when the file is missing. */
  cover?: boolean
}) {
  const router = useRouter()
  const [failed, setFailed] = useState(false)
  const refreshAttempted = useRef(false)
  const key = assetKey(src)

  useEffect(() => {
    refreshAttempted.current = false
    setFailed(false)
  }, [key])

  if ((!src || failed) && cover) {
    return (
      <span className="cover-fallback" role="img" aria-label={alt}>
        <Image className="book" src="/brand/logos/book-logo-paper.svg" alt="" width={472} height={317} />
        <Image className="emblem" src="/brand/logos/emblem-paper-gold-centre.svg" alt="" width={234} height={258} />
      </span>
    )
  }

  if (!src || failed) {
    return (
      <span className="publication-image-unavailable" role="img" aria-label={alt}>
        Image unavailable
      </span>
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      priority={priority}
      sizes={sizes}
      onError={() => {
        if (src.includes('/storage/v1/object/sign/') && !refreshAttempted.current) {
          refreshAttempted.current = true
          router.refresh()
          return
        }
        setFailed(true)
      }}
    />
  )
}
