import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getQuestion, getRelatedQuestions } from '@/lib/content'

export const dynamic = 'force-dynamic'

export default async function QuestionDetailPage({ params }: PageProps<'/explore/[slug]'>) {
  const { slug } = await params
  const question = await getQuestion(slug)
  if (!question) notFound()
  const [related] = await Promise.all([
    getRelatedQuestions(question.category_id, question.id),
  ])
  const category = question.category
  const publication = question.relatedPublication
  return (
    <main>
      <article className="question-detail">
        <Link href="/explore" className="back-link">← All questions</Link>
        <p className="eyebrow">{category?.name ?? 'Question'} / Editorial question</p>
        <h1>{question.title}</h1>
        <p className="question-dek">{question.introduction}</p>
        {publication ? (
          <aside className="answer-status published"><p className="eyebrow light">Complete answer published</p><h2>{publication.title}</h2><p>{publication.description}</p><Link className="button lime" href={`/publications/${publication.slug}`}>Read the publication</Link></aside>
        ) : (
          <aside className="answer-status"><p className="eyebrow">Editorial status</p><h2>Research in progress.</h2><p>This question does not yet have a completed answer. We do not publish unreviewed responses.</p></aside>
        )}
      </article>
      <section className="related-section"><p className="eyebrow">Keep exploring</p><h2>Related questions</h2><div>{related.map((item) => <Link href={`/explore/${item.slug}`} key={item.id}>{item.title}<span>→</span></Link>)}</div></section>
    </main>
  )
}
