import Image from 'next/image'
import { Arm } from '@/components/Arm'

export const metadata = { title: 'About' }

const principles = [
  ['Clarity', 'Complex subjects deserve language people can enter.'],
  ['Authenticity', 'Research and referencing come before publication.'],
  ['Accessibility', 'Knowledge should invite both specialist and new reader.'],
] as const

export default function AboutPage() {
  return (
    <main>
      <section className="about-hero tws-inverse tws-textured">
        <div className="wrap section">
          <h1>Understanding begins when we are willing to ask</h1>
        </div>
        <Arm />
      </section>
      <section className="about-grid">
        <div className="about-image tws-photo"><Image src="/images/manuscript-study.png" alt="An open historical manuscript beside contemporary research notes" fill sizes="(max-width: 760px) 100vw, 50vw" /></div>
        <div className="about-copy stack">
          <h2>Clear questions, careful research, accessible knowledge</h2>
          <p>THE WHY SERIES is an Islamic educational initiative built around the questions people genuinely ask. It is intended for Muslims and non-Muslims who want to understand with more depth and less assumption.</p>
          <p>Our editorial approach separates curiosity from conclusion. Questions can be shared publicly when approved, but answers appear only through completed, reviewed publications with appropriate references.</p>
        </div>
      </section>
      <section className="section section--tint">
        <div className="wrap stand">
          <h2>How we work</h2>
          <ul className="ruled-list">
            {principles.map(([name, detail]) => <li key={name}><h3>{name}</h3><p>{detail}</p></li>)}
          </ul>
        </div>
      </section>
    </main>
  )
}
