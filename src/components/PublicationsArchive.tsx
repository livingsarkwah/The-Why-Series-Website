'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArchivePagination } from '@/components/ArchivePagination'
import { CoverTransition } from '@/components/Editorial'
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
      <form className="archive-tools" onSubmit={search}>
        <div className="tws-field"><label htmlFor="publication-search">Search publications</label><input id="publication-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title or topic" /></div>
        <div className="tws-field"><label htmlFor="publication-category">Category</label><select id="publication-category" value={categorySlug ?? 'all'} onChange={(event) => navigate(event.target.value === 'all' ? undefined : event.target.value, query)}>
          <option value="all">All categories</option>
          {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
        </select></div>
        <button className="tws-button" type="submit">Search</button>
        <button className="clear-filter" type="button" onClick={() => { setQuery(''); navigate(undefined, '') }}>Clear filters</button>
      </form>
      <div className="publication-grid">
        {result.items.map((item, index) => (
          <article className={index === 0 ? 'publication-card feature' : 'publication-card'} key={item.id}>
            <Link href={`/publications/${item.slug}`} className="issue" aria-label={`Open ${item.title}`}>
              <CoverTransition id={item.id}><span className="cover"><SignedPublicationImage
                cover
                src={item.coverUrl}
                alt={`${item.title} cover`}
                sizes="(max-width: 900px) 90vw, 45vw"
              /></span></CoverTransition>
            </Link>
            <div><h2>{item.title}</h2><p className="meta">{[item.issue_number, item.category?.name, `${item.reading_time} min read`].filter(Boolean).join(' · ')}</p><p>{item.description}</p><Link href={`/publications/${item.slug}`}>Read publication</Link></div>
          </article>
        ))}
        {!result.items.length && <div className="empty-state"><h2>No publications found.</h2><p>Clear the filters to browse the complete archive.</p></div>}
      </div>
      <ArchivePagination result={result} pathname="/publications" categorySlug={categorySlug} query={initialQuery} />
    </>
  )
}
