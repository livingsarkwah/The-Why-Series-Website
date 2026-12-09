import Link from 'next/link'
import type { PageResult } from '@/lib/supabase/database.types'

export function ArchivePagination<T>({
  result,
  pathname,
  categorySlug,
  query,
}: {
  result: Pick<PageResult<T>, 'page' | 'totalPages' | 'total'>
  pathname: string
  categorySlug?: string
  query?: string
}) {
  if (result.totalPages < 2) return null

  const firstPage = Math.max(1, result.page - 2)
  const lastPage = Math.min(result.totalPages, result.page + 2)
  const pages = Array.from(
    { length: lastPage - firstPage + 1 },
    (_, index) => firstPage + index,
  )

  function href(page: number) {
    const params = new URLSearchParams()
    if (page > 1) params.set('page', String(page))
    if (categorySlug) params.set('category', categorySlug)
    if (query) params.set('q', query)
    const search = params.toString()
    return search ? `${pathname}?${search}` : pathname
  }

  return (
    <nav className="archive-pagination" aria-label="Pagination">
      <span className="pagination-count">{result.total} results</span>
      <div className="pagination-links">
        {result.page === 1
          ? <span className="disabled" aria-disabled="true">Previous</span>
          : <Link href={href(result.page - 1)}>Previous</Link>}
        {pages.map((page) => (
          <Link
            href={href(page)}
            key={page}
            aria-current={page === result.page ? 'page' : undefined}
            className={page === result.page ? 'current' : ''}
          >
            {page}
          </Link>
        ))}
        {result.page === result.totalPages
          ? <span className="disabled" aria-disabled="true">Next</span>
          : <Link href={href(result.page + 1)}>Next</Link>}
      </div>
    </nav>
  )
}
