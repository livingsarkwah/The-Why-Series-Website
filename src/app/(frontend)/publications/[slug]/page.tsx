import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PublicationReader } from '@/components/PublicationReader'
import { SignedPublicationImage } from '@/components/SignedPublicationImage'
import { getPublication } from '@/lib/content'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/publications/[slug]'>) {
  const { slug } = await params
  const publication = await getPublication(slug)
  if (!publication) return { title: 'Publication not found — THE WHY SERIES' }

  return {
    title: `${publication.title} — THE WHY SERIES`,
    description: publication.description,
    openGraph: {
      title: publication.title,
      description: publication.description,
    },
  }
}

export default async function PublicationDetailPage({
  params,
}: PageProps<'/publications/[slug]'>) {
  const { slug } = await params
  const publication = await getPublication(slug)
  if (!publication) notFound()

  const category = publication.category?.name ?? ''

  return (
    <main className="publication-detail">
      <section className="publication-hero">
        <Link href="/publications" className="back-link light">← Publication archive</Link>
        <div className="publication-hero-copy">
          <p className="eyebrow light">{category} / {publication.issue_number}</p>
          <h1>{publication.title}</h1>
          {publication.subtitle && <p className="publication-subtitle">{publication.subtitle}</p>}
          <p>{publication.description}</p>
          {publication.author_or_contributor && (
            <p className="publication-byline">{publication.author_or_contributor}</p>
          )}
          {publication.publicationContributors.length > 0 && (
            <p className="publication-byline">
              {publication.publicationContributors.map((contributor) =>
                contributor.role ? `${contributor.name} — ${contributor.role}` : contributor.name,
              ).join(', ')}
            </p>
          )}
          <div className="publication-data">
            <span>
              {new Date(publication.publication_date).toLocaleDateString('en', {
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <span>{publication.reading_time} min read</span>
          </div>
          <div className="button-row">
            <a href="#reader" className="button lime">Read now</a>
            {publication.pdfUrl && (
              <a href={publication.pdfUrl} className="button ghost" download>Download PDF</a>
            )}
          </div>
        </div>
        <div className="detail-cover">
          <SignedPublicationImage
            src={publication.coverUrl}
            alt={`${publication.title} cover`}
            priority
            sizes="(max-width: 900px) 85vw, 40vw"
          />
          <span>{publication.issue_number}</span>
        </div>
      </section>

      <div id="reader">
        <PublicationReader content={publication.content} />
      </div>

      {publication.references.length > 0 && (
        <section className="publication-references">
          <p className="eyebrow">Further reading</p>
          <h2>Sources &amp; references</h2>
          <ol>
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
        </section>
      )}

      {publication.relatedPublications.length > 0 && (
        <section className="related-publications">
          <p className="eyebrow">Continue reading</p>
          <h2>Related publications</h2>
          <div className="related-publication-grid">
            {publication.relatedPublications.map((related) => (
              <Link
                href={`/publications/${related.slug}`}
                className="related-publication-card"
                key={related.id}
              >
                <span className="related-publication-cover">
                  <SignedPublicationImage
                    src={related.coverUrl}
                    alt={`${related.title} cover`}
                    sizes="(max-width: 700px) 80vw, 25vw"
                  />
                </span>
                <span className="eyebrow">{related.issue_number}</span>
                <strong>{related.title}</strong>
                <span>{related.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="publication-note">
        <div className="publication-note-mark">
          <Image src="/brand-assets/emblem-green.svg" alt="" width={234} height={258} />
          <p className="eyebrow">Editorial note</p>
        </div>
        <h2>Designed elsewhere.<br /><em>Preserved here.</em></h2>
        <p>
          Read the publication as a continuous editorial article, with its separately uploaded
          PDF available for download.
        </p>
      </section>
    </main>
  )
}
