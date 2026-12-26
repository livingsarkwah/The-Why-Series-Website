import Link from 'next/link'
import { getCategories, getFeaturedPublication, getFeaturedQuestion, getRecentPublications } from '@/lib/content'
import { Arm } from '@/components/Arm'
import { NewsletterForm } from '@/components/Forms'
import { LightboxImage } from '@/components/LightboxImage'
import { SignedPublicationImage } from '@/components/SignedPublicationImage'

export const dynamic = 'force-dynamic'

const promises = [
  ['Every honest question is welcome', 'Whoever asks, whatever they ask. We never talk down.'],
  ['Every answer has a source', 'The Qur\u2019an, the Sunnah and recognised scholarship, cited so you can check.'],
  ['Every answer is reviewed', 'We review every answer before it is published.'],
  ['Where scholars differ, we say so', 'You get the main positions, not one chosen quietly.'],
] as const

export default async function HomePage() {
  const [categories, featuredQuestion, featuredPublication, recentPublications] = await Promise.all([
    getCategories(),
    getFeaturedQuestion(),
    getFeaturedPublication(),
    getRecentPublications(3),
  ])
  const readingRoomPublications = recentPublications.filter(
    (publication) => publication.id !== featuredPublication?.id,
  )

  return (
    <main>
      <section className="home-hero tws-inverse tws-textured">
        <div className="wrap">
          <div>
            <h1 className="tws-display-xl">Every question deserves an answer</h1>
            <p className="tws-lead">Understanding Islam, one question at a time.</p>
            <div className="button-row">
              <Link className="tws-button" href="/explore#ask">Ask a question</Link>
              <Link className="tws-button tws-button--secondary" href="/explore">Explore questions</Link>
            </div>
          </div>
        </div>
        <Arm />
      </section>

      <section className="section">
        <div className="wrap stand">
          <div className="stack">
            <h2>What we stand for</h2>
            <p>We begin with sincere questions, follow the research carefully, and publish what has been reviewed.</p>
          </div>
          <ul className="ruled-list">
            {promises.map(([promise, detail]) => (
              <li key={promise}><h3>{promise}</h3><p>{detail}</p></li>
            ))}
          </ul>
        </div>
      </section>

      {featuredQuestion && (
        <section className="section section--tint">
          <div className="wrap featured">
            <div className="tws-photo featured-photo">
              <LightboxImage src="/images/prayer-detail.png" alt="A worshipper seated during prayer in soft window light" caption="Visual study for the prayer issue" />
            </div>
            <div className="stack">
              <h2>{featuredQuestion.title}</h2>
              <p className="meta">Featured question · {featuredQuestion.category?.name ?? 'Explore'}</p>
              <p>{featuredQuestion.introduction}</p>
              <p><Link href={`/explore/${featuredQuestion.slug}`}>Follow the question</Link></p>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <div className="section-heading"><h2>Find your way in</h2></div>
          <ul className="category-list">
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={`/explore?category=${category.slug}`}><h3>{category.name}</h3><p>{category.description}</p></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {featuredPublication && (
        <section className="section section--tint">
          <div className="wrap latest">
            <div className="stack">
              <h2>{featuredPublication.title}</h2>
              <p className="meta">Latest publication · {featuredPublication.issue_number} · {featuredPublication.reading_time} min read</p>
              <p>{featuredPublication.description}</p>
              <p><Link className="tws-button" href={`/publications/${featuredPublication.slug}`}>Read publication</Link></p>
            </div>
            <Link href={`/publications/${featuredPublication.slug}`} className="cover" aria-label={`Open ${featuredPublication.title}`}>
              <SignedPublicationImage cover src={featuredPublication.coverUrl} alt={`${featuredPublication.title} cover`} sizes="(max-width: 760px) 90vw, 40vw" />
            </Link>
          </div>
        </section>
      )}

      {readingRoomPublications.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-heading">
              <h2>The reading room</h2>
              <Link href="/publications">View all publications</Link>
            </div>
            <ul className="ruled-list row-list">
              {readingRoomPublications.map((publication) => (
                <li key={publication.id}>
                  <Link href={`/publications/${publication.slug}`}>
                    <span className="meta">{publication.category?.name ?? 'Publication'} · {publication.reading_time} min read</span>
                    <span className="row-title">{publication.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="home-ask tws-inverse tws-textured">
        <div className="wrap section">
          <div className="stack">
            <h2>What have you always wanted to ask?</h2>
            <p className="tws-lead">Send us your why. Every submission is read privately by the editorial team.</p>
            <p><Link href="/explore#ask" className="tws-button">Ask a question</Link></p>
          </div>
        </div>
        <Arm />
      </section>

      <section className="section section--tint">
        <div className="wrap newsletter">
          <div className="stack">
            <h2>More good questions, straight to your inbox</h2>
            <p>Sign up for updates from THE WHY SERIES, including new publications and questions worth exploring.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </main>
  )
}
