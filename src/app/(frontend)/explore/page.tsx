import { PageOpening, PageTransition } from '@/components/Editorial'
import { pictures } from '@/lib/pictures'
import { ExploreArchive } from '@/components/ExploreArchive'
import { QuestionForm } from '@/components/Forms'
import { getCategories, getQuestionPage } from '@/lib/content'
import { launchOverride } from '@/lib/launch' // LAUNCH MODE

export const metadata = { title: 'Explore questions', description: 'Browse approved questions about Islam by topic and curiosity.' }
export const dynamic = 'force-dynamic'

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; category?: string; q?: string; launch?: string }>
}) {
  const params = await searchParams
  const pageNumber = Number.parseInt(params.page ?? '1', 10)
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1
  const categorySlug = params.category?.trim() || undefined
  const query = params.q?.trim() ?? ''
  const [categories, result] = await Promise.all([
    getCategories(),
    getQuestionPage({ page, categorySlug, query, launch: launchOverride(params.launch) /* LAUNCH MODE */ }),
  ])
  return (
    <PageTransition>
    <main>
      <PageOpening
        lines={['Questions are', 'where we begin']}
        lead="Browse the questions shaping our editorial work. Some lead to finished publications; others are still being researched."
        meta={<>{result.total} approved {result.total === 1 ? 'question' : 'questions'}{categorySlug || query ? ' match your filters' : ' so far'}</>}
        picture={pictures.explore}
        layout="cover"
      />
      <section className="archive wrap"><ExploreArchive categories={categories} result={result} categorySlug={categorySlug} query={query} /></section>
      <section id="ask" className="split">
        <div className="tws-inverse tws-textured stack">
          <h2>What do you want to understand?</h2>
          <p>Every submission is reviewed by the editorial team. It never becomes public automatically.</p>
        </div>
        <div className="split-form"><QuestionForm /></div>
      </section>
    </main>
    </PageTransition>
  )
}
