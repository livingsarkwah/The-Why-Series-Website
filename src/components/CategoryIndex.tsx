'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import type { Picture } from '@/components/Editorial'

type Item = { id: string; name: string; description: string | null; slug: string; picture: Picture }

/** The category list. Pointing at or tabbing to a row opens its picture. */
export function CategoryIndex({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0)
  // Once the first picture arrives, fetch the rest so none opens blank.
  const [ready, setReady] = useState(false)

  return (
    <div className="index">
      <div className="index-picture tws-photo" aria-hidden="true">
        {items.map((item, i) => (
          <Image key={item.id} src={item.picture.src} alt="" fill sizes="(max-width: 1040px) 1px, 40vw" loading={ready ? 'eager' : 'lazy'} onLoad={() => setReady(true)} data-state={i === active ? 'open' : i < active ? 'above' : 'below'} style={{ objectPosition: item.picture.position }} />
        ))}
      </div>
      <ul className="index-list">
        {items.map((item, i) => (
          <li key={item.id} data-reveal="">
            <Link href={`/explore?category=${item.slug}`} data-active={i === active || undefined} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
              <span className="index-thumb tws-photo"><Image src={item.picture.src} alt="" fill sizes="88px" style={{ objectPosition: item.picture.position }} /></span>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
