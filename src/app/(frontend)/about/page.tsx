import { Lines, PageTransition, Photo } from '@/components/Editorial'
import { pictures } from '@/lib/pictures'

export const metadata = { title: 'About' }

const principles = [
  ['Clarity', 'Complex subjects deserve language people can enter.'],
  ['Authenticity', 'Research and referencing come before publication.'],
  ['Accessibility', 'Knowledge should invite both specialist and new reader.'],
] as const

export default function AboutPage() {
  return (
    <PageTransition>
    <main>
      <section className="ask-band about-opening">
        <Photo picture={pictures.about} sizes="(max-width: 760px) 200vw, 125vw" priority />
        <div className="ask-panel tws-inverse tws-textured">
          <h1><Lines lines={['Understanding begins', 'when we are willing', 'to ask']} /></h1>
        </div>
      </section>
      <section className="section">
        <div className="wrap stand about-words">
          <div className="stack">
            <h2 data-reveal="">Clear questions, careful research, accessible knowledge</h2>
            <p className="tws-lead">THE WHY SERIES is an Islamic educational initiative built around the questions people genuinely ask. It is intended for Muslims and non-Muslims who want to understand with more depth and less assumption.</p>
            <p>Our editorial approach separates curiosity from conclusion. Questions can be shared publicly when approved, but answers appear only through completed, reviewed publications with appropriate references.</p>
          </div>
          <Photo picture={pictures.cordoba} sizes="(max-width: 760px) 100vw, 40vw" />
        </div>
      </section>
      <section className="section section--tint">
        <div className="wrap stand stand--words">
          <h2 data-reveal="">How we work</h2>
          <ul className="ruled-list">
            {principles.map(([name, detail]) => <li key={name} data-reveal=""><h3>{name}</h3><p>{detail}</p></li>)}
          </ul>
        </div>
      </section>
    </main>
    </PageTransition>
  )
}
