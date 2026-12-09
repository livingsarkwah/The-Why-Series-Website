'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArchivePagination } from '@/components/ArchivePagination'
import type { Category, PageResult, Question } from '@/lib/supabase/database.types'

export function ExploreArchive({
  categories,
  result,
  categorySlug,
  query: initialQuery,
}: {
  categories: Category[]
  result: PageResult<Question>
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
    router.push(search ? `/explore?${search}` : '/explore', { scroll: false })
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate(categorySlug, query)
  }

  return (
    <>
      <form className="archive-tools" onSubmit={search}>
        <label className="search-box"><span>Search the questions</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “prayer” or “history”" /></label>
        <button className="button lime" type="submit">Search</button>
        <button className="clear-filter" type="button" onClick={() => { setQuery(''); navigate(undefined, '') }}>Clear filters</button>
      </form>
      <div className="category-strip" role="group" aria-label="Filter by category">
        <button className={!categorySlug ? 'selected' : ''} onClick={() => navigate(undefined, query)}>All questions</button>
        {categories.map((item) => <button key={item.id} className={categorySlug === item.slug ? 'selected' : ''} onClick={() => navigate(item.slug, query)}>{item.name}</button>)}
      </div>
      <div className="question-list">
        {result.items.map((item, index) => {
          const cat = item.category?.name ?? 'Question'
          const hasPublication = Boolean(item.relatedPublication)
          return (
            <Link href={`/explore/${item.slug}`} className="question-row" key={item.id}>
              <span className="question-number">{String((result.page - 1) * result.pageSize + index + 1).padStart(2, '0')}</span>
              <div><p className="question-meta">{cat} {hasPublication && <b>Answer published</b>}</p><h2>{item.title}</h2><p>{item.introduction}</p></div>
              <span className="row-arrow" aria-hidden="true">↗</span>
            </Link>
          )
        })}
        {!result.items.length && <div className="empty-state"><h2>No questions found.</h2><p>Try a different subject, or submit the question you have in mind.</p></div>}
      </div>
      <ArchivePagination result={result} pathname="/explore" categorySlug={categorySlug} query={initialQuery} />
    </>
  )
}
