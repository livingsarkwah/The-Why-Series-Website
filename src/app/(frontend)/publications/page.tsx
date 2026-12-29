import { PageOpening, PageTransition } from '@/components/Editorial'
import { pictures } from '@/lib/pictures'
import { PublicationsArchive } from '@/components/PublicationsArchive'
import { getCategories, getPublicationPage } from '@/lib/content'
import { launchOverride } from '@/lib/launch' // LAUNCH MODE

export const metadata = { title: 'Publications', description: 'Read completed and reviewed digital publications from THE WHY SERIES.' }
export const dynamic = 'force-dynamic'

export default async function PublicationsPage({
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
    getPublicationPage({ page, categorySlug, query, launch: launchOverride(params.launch) /* LAUNCH MODE */ }),
  ])
  return (
    <PageTransition>
    <main>
      <PageOpening
        lines={['Research made', 'for reading']}
        lead="Read each completed issue here in the browser, or download the designed PDF."
        picture={pictures.publications}
        layout="panel"
      />
      <section className="archive wrap"><PublicationsArchive categories={categories} result={result} categorySlug={categorySlug} query={query} /></section>
    </main>
    </PageTransition>
  )
}
