import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PublicationReader } from '@/components/PublicationReader'
import { getPublication } from '@/lib/content'

export const dynamic = 'force-dynamic'

export default async function PublicationDetailPage({ params }: PageProps<'/publications/[slug]'>) {
  const { slug } = await params
  const publication = await getPublication(slug)
  if (!publication) notFound()
  const cover = publication.cover
  const pdf = publication.pdf
  const category = publication.category?.name ?? ''
  return (
    <main className="publication-detail">
      <section className="publication-hero">
        <Link href="/publications" className="back-link light">← Publication archive</Link>
        <div className="publication-hero-copy"><p className="eyebrow light">{category} / {publication.issue_number}</p><h1>{publication.title}</h1>{publication.subtitle && <p className="publication-subtitle">{publication.subtitle}</p>}<p>{publication.description}</p><div className="publication-data"><span>{new Date(publication.publication_date).toLocaleDateString('en', { month: 'long', year: 'numeric' })}</span><span>{publication.reading_time} min read</span><span>{publication.pages.length} pages</span></div><div className="button-row"><a href="#reader" className="button lime">Read now</a>{pdf?.url && <a href={pdf.url} className="button ghost" download>Download PDF</a>}</div></div>
        <div className="detail-cover">{cover?.url && <Image src={cover.url} alt={cover.alt} fill unoptimized priority sizes="(max-width: 900px) 85vw, 40vw" />}<span>{publication.issue_number}</span></div>
      </section>
      <div id="reader"><PublicationReader title={publication.title} pages={publication.pages} pdfUrl={pdf?.url} /></div>
      {publication.references.length > 0 && (
        <section className="publication-references">
          <p className="eyebrow">Further reading</p>
          <h2>Sources &amp; references</h2>
          <ol>
            {publication.references.map((reference) => (
              <li key={reference.id}>
                <span>{reference.author_or_institution ? `${reference.author_or_institution}. ` : ''}{reference.title}</span>
                {reference.book_or_publication_title && <span>. {reference.book_or_publication_title}</span>}
                {reference.chapter && <span>. {reference.chapter}</span>}
                {reference.page && <span>, p. {reference.page}</span>}
                {reference.volume && <span>, vol. {reference.volume}</span>}
                {reference.url?.startsWith('https://') || reference.url?.startsWith('http://')
                  ? <a href={reference.url} target="_blank" rel="noreferrer">Source link</a>
                  : null}
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className="publication-note"><p className="eyebrow">Editorial note</p><h2>Designed elsewhere.<br /><em>Preserved here.</em></h2><p>The reader presents uploaded page artwork without rebuilding or altering the original publication design. The PDF remains the definitive downloadable and printable edition.</p></section>
    </main>
  )
}
