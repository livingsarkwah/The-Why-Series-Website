import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CoverTransition, PageTransition } from '@/components/Editorial'
import { PublicationReader } from '@/components/PublicationReader'
import { SignedPublicationImage } from '@/components/SignedPublicationImage'
import { getPublication } from '@/lib/content'
import { launchOverride } from '@/lib/launch' // LAUNCH MODE

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params, searchParams }: PageProps<'/publications/[slug]'>) {
  const { slug } = await params
  const publication = await getPublication(slug, launchOverride((await searchParams).launch)) // LAUNCH MODE
  if (!publication) return { title: 'Publication not found' }

  return {
    title: publication.title,
    description: publication.description,
    openGraph: {
      title: publication.title,
      description: publication.description,
      images: ['/brand/og-default.jpg'],
    },
  }
}

export default async function PublicationDetailPage({
  params,
  searchParams,
}: PageProps<'/publications/[slug]'>) {
  const { slug } = await params
  const publication = await getPublication(slug, launchOverride((await searchParams).launch)) // LAUNCH MODE
  if (!publication) notFound()

  const category = publication.category?.name ?? ''

  return (
    <PageTransition>
    <main>
      <section className="publication-hero tws-inverse tws-textured">
        <div className="wrap">
          <Link href="/publications" className="back-link">All publications</Link>
          <div className="publication-hero-grid">
            <div className="stack">
              <h1>{publication.title}</h1>
              {publication.subtitle && <p className="tws-lead">{publication.subtitle}</p>}
              <p className="meta">
                {[
                  publication.issue_number,
                  category,
                  new Date(publication.publication_date).toLocaleDateString('en', { month: 'long', year: 'numeric' }),
                  `${publication.reading_time} min read`,
                ].filter(Boolean).join(' · ')}
              </p>
              <p>{publication.description}</p>
              {publication.author_or_contributor && <p className="meta">{publication.author_or_contributor}</p>}
              {publication.publicationContributors.length > 0 && (
                <p className="meta">
                  {publication.publicationContributors.map((contributor) =>
                    contributor.role ? `${contributor.name} (${contributor.role})` : contributor.name,
                  ).join(', ')}
                </p>
              )}
              <div className="button-row">
                <a href="#reader" className="tws-button">Read now</a>
                {publication.pdfUrl && (
                  <a href={publication.pdfUrl} className="tws-button tws-button--secondary" download>Download PDF</a>
                )}
              </div>
            </div>
            <div className="issue">
              <CoverTransition id={publication.id}><div className="cover">
              <SignedPublicationImage
                cover
                src={publication.coverUrl}
                alt={`${publication.title} cover`}
                priority
                sizes="(max-width: 760px) 85vw, 35vw"
              />
              </div></CoverTransition>
            </div>
          </div>
        </div>
      </section>

      <div id="reader">
        <PublicationReader content={publication.content} />
      </div>

      {publication.references.length > 0 && (
        <section className="section section--tint">
          <div className="wrap">
            <h2>Sources and references</h2>
            <ol className="references">
            {publication.references.map((reference) => (
              <li key={reference.id}>
                <span>
                  {reference.author_or_institution
                    ? `${reference.author_or_institution}. `
                    : ''}
                  {reference.title}
                </span>
                {reference.book_or_publication_title && (
                  <span>. {reference.book_or_publication_title}</span>
                )}
                {reference.chapter && <span>. {reference.chapter}</span>}
                {reference.page && <span>, p. {reference.page}</span>}
                {reference.volume && <span>, vol. {reference.volume}</span>}
                {reference.url?.startsWith('https://') && (
                  <a href={reference.url} target="_blank" rel="noreferrer">Source link</a>
                )}
              </li>
            ))}
            </ol>
          </div>
        </section>
      )}

      {publication.relatedPublications.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-heading"><h2>Related publications</h2></div>
            <div className="related-grid">
              {publication.relatedPublications.map((related) => (
                <Link href={`/publications/${related.slug}`} key={related.id} data-reveal="">
                  <span className="cover">
                    <SignedPublicationImage
                      cover
                      src={related.coverUrl}
                      alt={`${related.title} cover`}
                      sizes="(max-width: 760px) 45vw, 28vw"
                    />
                  </span>
                  <span className="row-title">{related.title}</span>
                  <span className="meta">{related.issue_number}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="publication-note wrap">
        <hr className="tws-rule" />
        <p className="meta">
          This page presents the publication as a continuous article. {publication.pdfUrl ? 'The original designed issue is available as a PDF.' : ''}
        </p>
      </section>
    </main>
    </PageTransition>
  )
}
