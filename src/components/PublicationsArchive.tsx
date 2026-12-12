'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArchivePagination } from '@/components/ArchivePagination'
import { SignedPublicationImage } from '@/components/SignedPublicationImage'
import type { Category, PageResult, Publication } from '@/lib/supabase/database.types'

export function PublicationsArchive({
  categories,
  result,
  categorySlug,
  query: initialQuery,
}: {
  categories: Category[]
  result: PageResult<Publication>
  categorySlug?: string
  query: string
}) {
  const router = useRouter()
  const [query, setQuery] = useState(initialQuery)
  useEffect(() => setQuery(initialQuery), [initialQuery])

  function navigate(nextCategory: string | undefined, nextQuery: string) {
    const params = new URLSearchParams()
    if (nextCategory) params.set('category', nextCategory)
    if (nextQuery.trim()) params.set('q', nextQuery.trim())
    const search = params.toString()
    router.push(search ? `/publications?${search}` : '/publications', { scroll: false })
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate(categorySlug, query)
  }

  return (
    <>
      <form className="archive-tools on-dark" onSubmit={search}>
        <label className="search-box"><span>Search publications</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the library" /></label>
        <select value={categorySlug ?? 'all'} onChange={(event) => navigate(event.target.value === 'all' ? undefined : event.target.value, query)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
        </select>
        <button className="button lime" type="submit">Search</button>
        <button className="clear-filter" type="button" onClick={() => { setQuery(''); navigate(undefined, '') }}>Clear filters</button>
      </form>
      <div className="publication-grid">
        {result.items.map((item, index) => (
          <article className={index === 0 ? 'publication-card feature' : 'publication-card'} key={item.id}>
            <Link href={`/publications/${item.slug}`} className="cover-wrap">
              <SignedPublicationImage
                src={item.coverUrl}
                alt={`${item.title} cover`}
                sizes="(max-width: 900px) 90vw, 45vw"
              />
              <span className="issue-badge">{item.issue_number}</span>
            </Link>
            <div className="publication-copy"><p className="eyebrow light">{item.category?.name ?? ''} · {item.reading_time} min</p><h2>{item.title}</h2><p>{item.description}</p><Link className="text-link light" href={`/publications/${item.slug}`}>Open publication <span>→</span></Link></div>
          </article>
        ))}
        {!result.items.length && <div className="empty-state dark"><h2>No publications found.</h2><p>Clear the filters to browse the complete archive.</p></div>}
      </div>
      <ArchivePagination result={result} pathname="/publications" categorySlug={categorySlug} query={initialQuery} />
    </>
  )
}
