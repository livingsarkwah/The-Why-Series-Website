import Image from 'next/image'

export const metadata = { title: 'About — THE WHY SERIES' }

export default function AboutPage() {
  return (
    <main>
      <section className="about-hero"><p className="eyebrow light">About / Our purpose</p><h1>Understanding begins<br />when we are willing<br /><em>to ask.</em></h1></section>
      <section className="about-grid">
        <div className="about-image"><Image src="/images/manuscript-study.png" alt="An open historical manuscript beside contemporary research notes" fill sizes="(max-width: 900px) 100vw, 50vw" /></div>
        <div className="about-copy"><p className="eyebrow">Why we exist</p><h2>Clear questions.<br />Careful research.<br /><em>Accessible knowledge.</em></h2><p>THE WHY SERIES is an Islamic educational initiative built around the questions people genuinely ask. It is intended for Muslims and non-Muslims who want to understand with more depth and less assumption.</p><p>Our editorial approach separates curiosity from conclusion. Questions can be shared publicly when approved, but answers appear only through completed, reviewed publications with appropriate references.</p></div>
      </section>
      <section className="principles"><p className="section-number">03</p><div><p>01</p><h3>Clarity</h3><span>Complex subjects deserve language people can enter.</span></div><div><p>02</p><h3>Authenticity</h3><span>Research and referencing come before publication.</span></div><div><p>03</p><h3>Accessibility</h3><span>Knowledge should invite both specialist and new reader.</span></div></section>
    </main>
  )
}
