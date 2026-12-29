import Image from 'next/image'
import { Motion } from '@/components/Motion'
import { ViewTransition, type CSSProperties, type ReactNode } from 'react'

const index = (i: number) => ({ '--i': i }) as CSSProperties

/** Fades one page into the next. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <>
      <ViewTransition enter="page" exit="page" default="none">{children}</ViewTransition>
      <Motion />
    </>
  )
}

/** A cover keeps its identity from a list to its publication page. */
export function CoverTransition({ id, children }: { id: string; children: ReactNode }) {
  return <ViewTransition name={`cover-${id}`} share="cover" default="none">{children}</ViewTransition>
}

/** A headline set line by line, each line rising into place. */
export function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line, i) => (
    <span className="line" key={line}><span style={index(i)}>{line}{i < lines.length - 1 && ' '}</span></span>
  ))
}

/** A statement that inks in word by word as it is read down the page. */
export function InkText({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(' ')
  return (
    <p className={`ink tws-statement ${className}`} data-progress style={{ '--n': words.length } as CSSProperties}>
      {words.map((word, i) => <span key={i} style={index(i)}>{word}{i < words.length - 1 && ' '}</span>)}
    </p>
  )
}

export type Picture = { src: string; alt: string; position?: string; mobilePosition?: string; logo?: boolean; credit?: string }

/** A graded photograph that wipes open and drifts slightly inside its frame. */
export function Photo({
  picture,
  className = '',
  sizes,
  priority = false,
  caption = true,
}: {
  picture: Picture
  className?: string
  sizes: string
  priority?: boolean
  caption?: boolean
}) {
  return (
    <figure className={`photo ${picture.logo ? 'photo--logo ' : ''}${className}`}>
      <div className="tws-photo" data-reveal="" data-progress="">
        <Image src={picture.src} alt={picture.alt} fill sizes={sizes} priority={priority} style={{ '--position': picture.position, '--position-mobile': picture.mobilePosition } as CSSProperties} />
      </div>
      {caption && picture.credit && <figcaption>{picture.credit}</figcaption>}
    </figure>
  )
}

/**
 * Opening spread for the inner pages.
 * - `split`: words on the left, a tall picture on the right.
 * - `cover`: the picture fills the opening behind the words; on phones it sits above them.
 * - `panel`: the picture fills the opening, with the words on a green panel over its lower part.
 */
export function PageOpening({
  lines,
  lead,
  meta,
  picture,
  layout = 'split',
}: {
  lines: readonly string[]
  lead: ReactNode
  meta?: ReactNode
  picture: Picture
  layout?: 'split' | 'cover' | 'panel'
}) {
  return (
    <section className={`opening opening--${layout}`}>
      <div className={`opening-words${layout === 'panel' ? ' tws-inverse' : ''}`}>
        <h1><Lines lines={lines} /></h1>
        <p className="tws-lead rise">{lead}</p>
        {meta && <p className="meta rise">{meta}</p>}
      </div>
      <Photo picture={picture} sizes={layout === 'split' ? '(max-width: 760px) 100vw, 45vw' : '115vw'} priority />
    </section>
  )
}
