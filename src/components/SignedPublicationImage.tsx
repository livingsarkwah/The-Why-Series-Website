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
}: {
  src: string | null
  alt: string
  sizes?: string
  priority?: boolean
}) {
  const router = useRouter()
  const [failed, setFailed] = useState(false)
  const refreshAttempted = useRef(false)
  const key = assetKey(src)

  useEffect(() => {
    refreshAttempted.current = false
    setFailed(false)
  }, [key])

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
