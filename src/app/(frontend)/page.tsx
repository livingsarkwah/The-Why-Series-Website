import Image from 'next/image'
import Link from 'next/link'
import { getCategories, getFeaturedPublication, getFeaturedQuestion, getRecentPublications } from '@/lib/content'
import { NewsletterForm } from '@/components/Forms'
import { LightboxImage } from '@/components/LightboxImage'
import { SignedPublicationImage } from '@/components/SignedPublicationImage'

export const dynamic = 'force-dynamic'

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
      <section className="home-hero">
        <Image src="/images/hero-courtyard.png" alt="Sunlight crosses a quiet Islamic courtyard at dawn" fill priority sizes="100vw" />
        <div className="hero-shade" />
        <div className="hero-content">
          <p className="eyebrow light">Understanding Islam, one question at a time</p>
          <h1>Every Question<br />Deserves <em>an Answer.</em></h1>
          <p className="hero-intro">Exploring the questions people ask about Islam, one thoughtful publication at a time.</p>
          <div className="button-row"><Link className="button lime" href="/explore">Explore questions</Link><Link className="button ghost" href="/explore#ask">Ask a question</Link></div>
        </div>
        
      </section>

      <section className="manifesto">
        <p className="section-number">01</p>
        <div><p className="eyebrow">Our premise</p><h2>Curiosity is where<br /><em>understanding begins.</em></h2></div>
        <p className="manifesto-copy">We begin with sincere questions, follow the research carefully, and publish what has been reviewed. No instant answers. No assumptions. Just accessible knowledge with the space to think.</p>
      </section>

      {featuredQuestion && (
        <section className="featured-question">
          <div className="featured-photo"><LightboxImage src="/images/prayer-detail.png" alt="A worshipper seated during prayer in soft window light" caption="Visual study for the prayer issue" /></div>
          <div className="featured-copy">
            <p className="eyebrow light">Featured question · {featuredQuestion.category?.name ?? 'Explore'}</p>
            <h2>{featuredQuestion.title}</h2>
            <p>{featuredQuestion.introduction}</p>
            <Link className="text-link light" href={`/explore/${featuredQuestion.slug}`}>Follow the question <span>→</span></Link>
          </div>
          <p className="vertical-word" aria-hidden="true">WHY?</p>
        </section>
      )}

      <section className="category-section">
        <div className="section-heading"><p className="section-number">02</p><div><p className="eyebrow">Find your way in</p><h2>{categories.length || 'Many'} ways to<br /><em>begin a question.</em></h2></div></div>
        <div className="category-mosaic">
          {categories.map((category, index) => (
            <Link href={`/explore?category=${category.slug}`} className={`category-tile tile-${(index % 4) + 1}`} key={category.id}>
              <span>{String(index + 1).padStart(2, '0')}</span><h3>{category.name}</h3><p>{category.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {featuredPublication && (
        <section className="latest-section">
          <div className="latest-copy"><p className="eyebrow light">Latest publication · {featuredPublication.issue_number}</p><h2>{featuredPublication.title}</h2><p>{featuredPublication.description}</p><div className="publication-data"><span>{featuredPublication.reading_time} min read</span><span>{new Date(featuredPublication.publication_date).getFullYear()}</span></div><Link className="button lime" href={`/publications/${featuredPublication.slug}`}>Read publication</Link></div>
          <Link href={`/publications/${featuredPublication.slug}`} className="latest-cover" aria-label={`Open ${featuredPublication.title}`}>
            <SignedPublicationImage src={featuredPublication.coverUrl} alt={`${featuredPublication.title} cover`} sizes="(max-width: 900px) 90vw, 45vw" />
            <span className="cover-title">THE<br />WHY<br />SERIES</span>
          </Link>
        </section>
      )}

      {readingRoomPublications.length > 0 && (
        <section className="home-recent">
          <div className="home-recent-heading">
            <div><p className="eyebrow">The reading room</p><h2>Recently published.</h2></div>
            <Link href="/publications" className="text-link">View the archive <span>→</span></Link>
          </div>
          <div className="home-recent-grid">
            {readingRoomPublications.map((publication) => (
              <Link href={`/publications/${publication.slug}`} className="home-recent-card" key={publication.id}>
                <span className="home-recent-cover">
                  <SignedPublicationImage src={publication.coverUrl} alt={`${publication.title} cover`} sizes="(max-width: 700px) 85vw, 30vw" />
                </span>
                <span className="eyebrow">{publication.category?.name ?? 'Publication'} · {publication.reading_time} min</span>
                <strong>{publication.title}</strong>
                <span>{publication.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-ask">
        <p className="eyebrow">Your turn</p>
        <h2>Something you&apos;ve<br /><em>always wanted to ask?</em></h2>
        <Link href="/explore#ask" className="circle-link">Ask a<br />question <span>↗</span></Link>
      </section>

      <section className="newsletter-section">
        <div>
          <p className="eyebrow">Letters from the editors</p>
          <h2>More good questions.<br /><em>Straight to your inbox.</em></h2>
          <p>Sign up for updates from THE WHY SERIES, including new publications and questions worth exploring.</p>
        </div>
        <NewsletterForm />
      </section>
    </main>
  )
}
