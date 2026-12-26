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
        <div className="tws-field"><label htmlFor="question-search">Search the questions</label><input id="question-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “prayer” or “history”" /></div>
        <button className="tws-button" type="submit">Search</button>
        <button className="clear-filter" type="button" onClick={() => { setQuery(''); navigate(undefined, '') }}>Clear filters</button>
      </form>
      <div className="category-filter" role="group" aria-label="Filter by category">
        <button type="button" aria-pressed={!categorySlug} onClick={() => navigate(undefined, query)}>All questions</button>
        {categories.map((item) => <button key={item.id} type="button" aria-pressed={categorySlug === item.slug} onClick={() => navigate(item.slug, query)}>{item.name}</button>)}
      </div>
      <div className="ruled-list row-list">
        {result.items.map((item) => {
          const cat = item.category?.name ?? 'Question'
          const hasPublication = Boolean(item.relatedPublication)
          return (
            <Link href={`/explore/${item.slug}`} className="question-row" key={item.id}>
              <p className="meta">{cat} {hasPublication && <span className="answered">Answer published</span>}</p>
              <div><h2 className="row-title">{item.title}</h2><p>{item.introduction}</p></div>
            </Link>
          )
        })}
        {!result.items.length && <div className="empty-state"><h2>No questions found.</h2><p>Try a different subject, or submit the question you have in mind.</p></div>}
      </div>
      <ArchivePagination result={result} pathname="/explore" categorySlug={categorySlug} query={initialQuery} />
    </>
  )
}
