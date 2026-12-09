import { ExploreArchive } from '@/components/ExploreArchive'
import { QuestionForm } from '@/components/Forms'
import { getCategories, getQuestionPage } from '@/lib/content'

export const metadata = { title: 'Explore Questions — THE WHY SERIES', description: 'Browse approved questions about Islam by topic and curiosity.' }
export const dynamic = 'force-dynamic'

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; category?: string; q?: string }>
}) {
  const params = await searchParams
  const pageNumber = Number.parseInt(params.page ?? '1', 10)
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1
  const categorySlug = params.category?.trim() || undefined
  const query = params.q?.trim() ?? ''
  const [categories, result] = await Promise.all([
    getCategories(),
    getQuestionPage({ page, categorySlug, query }),
  ])
  return (
    <main>
      <section className="page-intro explore-intro">
        <p className="eyebrow">Explore / Question archive</p>
        <h1>Questions are<br /><em>where we begin.</em></h1>
        <p>Browse the questions shaping our editorial work. Some lead to finished publications; others are still being researched.</p>
        <div className="intro-count"><strong>{result.total}</strong><span>approved questions<br />and growing</span></div>
      </section>
      <section className="archive-section"><ExploreArchive categories={categories} result={result} categorySlug={categorySlug} query={query} /></section>
      <section id="ask" className="ask-section">
        <div className="ask-heading"><p className="eyebrow light">Ask privately</p><h2>What do you<br /><em>want to understand?</em></h2><p>Every submission is reviewed by the editorial team. It never becomes public automatically.</p></div>
        <QuestionForm />
      </section>
    </main>
  )
}
