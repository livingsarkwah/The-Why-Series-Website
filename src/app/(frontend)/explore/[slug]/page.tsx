import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageTransition, Photo } from '@/components/Editorial'
import { categoryPicture } from '@/lib/pictures'
import { getQuestion, getRelatedQuestions } from '@/lib/content'
import { launchOverride } from '@/lib/launch' // LAUNCH MODE

export const dynamic = 'force-dynamic'

export default async function QuestionDetailPage({ params, searchParams }: PageProps<'/explore/[slug]'>) {
  const { slug } = await params
  const question = await getQuestion(slug, launchOverride((await searchParams).launch)) // LAUNCH MODE
  if (!question) notFound()
  const [related] = await Promise.all([
    getRelatedQuestions(question.category_id, question.id),
  ])
  const category = question.category
  const publication = question.relatedPublication
  return (
    <PageTransition>
    <main>
      <article className="question-detail wrap">
        <Link href="/explore" className="back-link">All questions</Link>
        <div className="question-spread">
          <div className="stack">
            <h1>{question.title}</h1>
            <p className="meta">{category?.name ?? 'Question'}</p>
            <p className="tws-lead">{question.introduction}</p>
          </div>
          <Photo picture={categoryPicture(category?.name)} sizes="(max-width: 760px) 100vw, 35vw" priority />
        </div>
        {publication ? (
          <aside className="answer-status tws-inverse stack">
            <h2>{publication.title}</h2>
            <p>The complete answer to this question is published.</p>
            <p>{publication.description}</p>
            <p><Link className="tws-button" href={`/publications/${publication.slug}`}>Read the answer</Link></p>
          </aside>
        ) : (
          <aside className="answer-status stack">
            <h2>Research in progress</h2>
            <p>This question does not yet have a completed answer. We do not publish unreviewed responses.</p>
          </aside>
        )}
      </article>
      {related.length > 0 && (
        <section className="section section--tint">
          <div className="wrap">
            <div className="section-heading"><h2>Related questions</h2></div>
            <ul className="ruled-list row-list">
              {related.map((item) => (
                <li key={item.id} data-reveal="">
                  <Link href={`/explore/${item.slug}`}><span className="meta">{item.category?.name ?? category?.name ?? 'Question'}</span><span className="row-title">{item.title}</span></Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
    </PageTransition>
  )
}
