import { PublicationsArchive } from '@/components/PublicationsArchive'
import { getCategories, getPublicationPage } from '@/lib/content'

export const metadata = { title: 'Publications — THE WHY SERIES', description: 'Read completed and reviewed digital publications from THE WHY SERIES.' }
export const dynamic = 'force-dynamic'

export default async function PublicationsPage({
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
    getPublicationPage({ page, categorySlug, query }),
  ])
  return (
    <main className="publications-page">
      <section className="page-intro publications-intro">
        <p className="eyebrow light">Publications / Digital library</p>
        <h1>Research made<br /><em>for reading.</em></h1>
        <p>Completed issues preserve their original visual design in a focused digital reader, with downloadable PDFs for every release.</p>
      </section>
      <section className="publications-archive"><PublicationsArchive categories={categories} result={result} categorySlug={categorySlug} query={query} /></section>
    </main>
  )
}
