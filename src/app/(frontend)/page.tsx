import type { Metadata, ResolvingMetadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { getCategories, getFeaturedPublication, getFeaturedQuestion, getRecentPublications } from '@/lib/content'
import { Arm } from '@/components/Arm'
import { CategoryIndex } from '@/components/CategoryIndex'
import { CoverTransition, InkText, Lines, PageTransition, Photo } from '@/components/Editorial'
import { NewsletterForm } from '@/components/Forms'
import { LaunchHero } from '@/components/LaunchHero' // LAUNCH MODE
import { SignedPublicationImage } from '@/components/SignedPublicationImage'
import { LAUNCH_AT, isLaunched, launchDescription, launchOverride } from '@/lib/launch' // LAUNCH MODE
import { categoryPicture, pictures } from '@/lib/pictures'

export const dynamic = 'force-dynamic'

const promises = [
  ['Every honest question is welcome', 'Whoever asks, whatever they ask. We never talk down.'],
  ['Every answer has a source', 'The Qur\u2019an, the Sunnah and recognised scholarship, cited so you can check.'],
  ['Every answer is reviewed', 'We review every answer before it is published.'],
  ['Where scholars differ, we say so', 'You get the main positions, not one chosen quietly.'],
] as const

// LAUNCH MODE: the pre-launch description. Afterwards the layout's metadata applies.
export async function generateMetadata(
  { searchParams }: PageProps<'/'>,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  if (isLaunched(launchOverride((await searchParams).launch))) return {}
  const { openGraph, twitter } = await parent
  const title = 'THE WHY SERIES'
  return {
    description: launchDescription,
    openGraph: { title, description: launchDescription, images: openGraph?.images },
    twitter: { card: 'summary_large_image', title, description: launchDescription, images: twitter?.images },
  }
}

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  // LAUNCH MODE: decided once, before the queries, so one page never mixes both modes
  const launch = launchOverride((await searchParams).launch)
  const launched = isLaunched(launch)
  const [categories, featuredQuestion, featuredPublication, recentPublications] = await Promise.all([
    getCategories(),
    getFeaturedQuestion(launch),
    getFeaturedPublication(launch),
    getRecentPublications(3, launch),
  ])
  const readingRoomPublications = recentPublications.filter(
    (publication) => publication.id !== featuredPublication?.id,
  )

  return (
    <PageTransition>
    <main>
      {/* LAUNCH MODE: after launch, keep only the normal hero */}
      {!launched ? <LaunchHero serverNow={Date.now()} launchAt={LAUNCH_AT} /> : (
      <section className="hero tws-inverse tws-textured">
        <div className="wrap">
          <div className="hero-words">
            <h1 className="tws-display-xl"><Lines lines={['Every question', 'deserves', 'an answer']} /></h1>
            <p className="tws-lead rise">Understanding Islam, one question at a time.</p>
            <div className="button-row rise">
              <Link className="tws-button" href="/explore#ask">Ask a question</Link>
              <Link className="tws-button tws-button--secondary" href="/explore">Explore questions</Link>
            </div>
          </div>
        </div>
        {/* The arm of the emblem, a question mark, as a window */}
        <div className="hero-window" data-progress="">
          <Arm />
          <div className="hero-photo"><Image src={pictures.courtyard.src} alt={pictures.courtyard.alt} fill priority sizes="(max-width: 760px) 90vw, 50vw" /></div>
        </div>
      </section>
      )}

      <section className="section">
        <div className="wrap">
          <InkText className="statement" text="We begin with sincere questions, follow the research carefully, and publish what has been reviewed." />
          <div className="stand">
            <Photo picture={pictures.bookLogo} sizes="(max-width: 760px) 100vw, 40vw" />
            <div>
              <h2>What we stand for</h2>
              <ul className="ruled-list">
                {promises.map(([promise, detail]) => (
                  <li key={promise} data-reveal=""><h3>{promise}</h3><p>{detail}</p></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {featuredQuestion && (
        <section className="spread">
          <Photo picture={pictures.prayer} sizes="(max-width: 760px) 100vw, 60vw" />
          <div className="spread-panel tws-inverse tws-textured stack">
            <h2 data-reveal="">{featuredQuestion.title}</h2>
            <p className="meta">Featured question · {featuredQuestion.category?.name ?? 'Explore'}</p>
            <p>{featuredQuestion.introduction}</p>
            <p><Link href={`/explore/${featuredQuestion.slug}`}>Follow the question</Link></p>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <div className="section-heading"><h2 data-reveal="">Find your way in</h2></div>
          <CategoryIndex items={categories.map(({ id, name, description, slug }) => ({ id, name, description, slug, picture: categoryPicture(name) }))} />
        </div>
      </section>

      {/* LAUNCH MODE: `launched` */}
      {launched && featuredPublication && (
        <section className="section section--tint latest-section">
          <div className="wrap latest">
            <Link href={`/publications/${featuredPublication.slug}`} className="issue" aria-label={`Open ${featuredPublication.title}`} data-reveal="">
              <CoverTransition id={featuredPublication.id}>
                <span className="cover">
                  <SignedPublicationImage cover src={featuredPublication.coverUrl} alt={`${featuredPublication.title} cover`} sizes="(max-width: 760px) 90vw, 40vw" />
                </span>
              </CoverTransition>
            </Link>
            <div className="stack">
              <h2 data-reveal="">{featuredPublication.title}</h2>
              <p className="meta">Latest publication · {featuredPublication.issue_number} · {featuredPublication.reading_time} min read</p>
              <p className="tws-lead">{featuredPublication.description}</p>
              <p><Link className="tws-button" href={`/publications/${featuredPublication.slug}`}>Read publication</Link></p>
            </div>
          </div>
        </section>
      )}

      {/* LAUNCH MODE: `launched` */}
      {launched && readingRoomPublications.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-heading">
              <h2 data-reveal="">The reading room</h2>
              <Link href="/publications">View all publications</Link>
            </div>
            <ul className="ruled-list row-list with-covers">
              {readingRoomPublications.map((publication) => (
                <li key={publication.id} data-reveal="">
                  <Link href={`/publications/${publication.slug}`}>
                    <CoverTransition id={publication.id}>
                      <span className="cover"><SignedPublicationImage cover src={publication.coverUrl} alt="" sizes="120px" /></span>
                    </CoverTransition>
                    <span className="meta">{publication.category?.name ?? 'Publication'} · {publication.reading_time} min read</span>
                    <span className="row-title">{publication.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="ask-band">
        <Photo picture={pictures.manuscript} sizes="100vw" />
        <div className="ask-panel tws-inverse tws-textured" data-progress="">
          <div className="stack">
            <h2 data-reveal="">What have you always wanted to ask?</h2>
            <p className="tws-lead">Send us your why. Every submission is read privately by the editorial team.</p>
            <p><Link href="/explore#ask" className="tws-button">Ask a question</Link></p>
          </div>
          <Arm />
        </div>
      </section>

      {/* LAUNCH MODE: the id is the target of "Get notified" */}
      <section id="newsletter" className="section section--tint">
        <div className="wrap newsletter">
          <div className="stack">
            <h2 data-reveal="">More good questions, straight to your inbox</h2>
            <p>Sign up for updates from THE WHY SERIES, including new publications and questions worth exploring.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </main>
    </PageTransition>
  )
}
