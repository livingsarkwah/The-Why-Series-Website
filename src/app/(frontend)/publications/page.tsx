import { PublicationsArchive } from '@/components/PublicationsArchive'
import { getCategories, getPublicationPage } from '@/lib/content'

export const metadata = { title: 'Publications', description: 'Read completed and reviewed digital publications from THE WHY SERIES.' }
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
    <main>
      <section className="page-intro wrap">
        <h1>Research made for reading</h1>
        <p className="tws-lead">Read each completed issue here in the browser, or download the designed PDF.</p>
      </section>
      <section className="archive wrap"><PublicationsArchive categories={categories} result={result} categorySlug={categorySlug} query={query} /></section>
    </main>
  )
}
