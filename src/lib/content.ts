import { cache } from 'react'
import { publicationsDueBy, type LaunchOverride } from '@/lib/launch' // LAUNCH MODE
import { createPublicSupabaseClient } from '@/lib/supabase/server'
import type {
  Category,
  PageResult,
  Publication,
  PublicationContributor,
  PublicationRow,
  PublicationSummary,
  Question,
} from '@/lib/supabase/database.types'

const pageSize = 12
const signedUrlLifetimeSeconds = 60 * 60
const publicationColumns =
  'id,title,slug,subtitle,description,category_id,issue_number,publication_date,reading_time,author_or_contributor,contributors,featured,status,cover_path,pdf_path,content,created_at,updated_at'

function assertNoError(error: { message: string } | null) {
  if (error) throw new Error(`Supabase content query failed: ${error.message}`)
}

async function withContentFallback<T>(
  source: string,
  load: () => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await load()
  } catch (error) {
    console.error(`Could not load ${source}:`, error)
    return fallback
  }
}

function unique(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))]
}

async function getSignedStorageUrls(paths: string[]) {
  const uniquePaths = unique(paths)
  const urlsByPath = new Map<string, string>()
  if (uniquePaths.length === 0) return urlsByPath

  let data
  try {
    const result = await createPublicSupabaseClient()
      .storage.from('publication-files')
      .createSignedUrls(uniquePaths, signedUrlLifetimeSeconds)
    if (result.error) {
      console.error('Could not create signed publication file URLs:', result.error.message)
      return urlsByPath
    }
    data = result.data
  } catch (error) {
    console.error('Could not create signed publication file URLs:', error)
    return urlsByPath
  }

  for (const [index, result] of data.entries()) {
    if (result.path && result.signedUrl) {
      urlsByPath.set(result.path, result.signedUrl)
    } else {
      console.error('Could not create a signed publication file URL:', result.error)
      const requestedPath = uniquePaths[index]
      if (requestedPath && result.signedUrl) urlsByPath.set(requestedPath, result.signedUrl)
    }
  }
  return urlsByPath
}

async function getCategoryMap(ids: string[]) {
  const categoriesById = new Map<string, Category>()
  if (ids.length === 0) return categoriesById

  try {
    const supabase = createPublicSupabaseClient()
    const { data, error } = await supabase.from('categories').select('*').in('id', ids)
    assertNoError(error)
    for (const category of data ?? []) categoriesById.set(category.id, category)
  } catch (error) {
    console.error('Could not load publication categories:', error)
  }
  return categoriesById
}

async function addPublicationUrls(
  rows: PublicationRow[],
  includePDF = false,
): Promise<Publication[]> {
  const [categoriesById, coverUrls] = await Promise.all([
    getCategoryMap(unique(rows.map((item) => item.category_id))),
    getSignedStorageUrls(rows.map((row) => row.cover_path)),
  ])

  return Promise.all(
    rows.map(async (row) => {
      return {
        ...row,
        category: categoriesById.get(row.category_id) ?? null,
        coverUrl: coverUrls.get(row.cover_path) ?? null,
        pdfUrl:
          includePDF && row.pdf_path
            ? `/publications/${encodeURIComponent(row.slug)}/download`
            : null,
        publicationContributors: parseContributors(row.contributors),
        references: [],
        relatedPublications: [],
      }
    }),
  )
}

function parseContributors(value: PublicationRow['contributors']): PublicationContributor[] {
  if (!Array.isArray(value)) return []

  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    const name = item.name
    const role = item.role
    if (typeof name !== 'string' || !name.trim()) return []
    return [{ name: name.trim(), role: typeof role === 'string' ? role : null }]
  })
}

async function loadCategories(): Promise<Category[]> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('active', true)
    .order('display_order')
  assertNoError(error)
  return data ?? []
}

export function getCategories(): Promise<Category[]> {
  return withContentFallback('categories', loadCategories, [])
}

async function loadFeaturedQuestion(launch?: LaunchOverride): Promise<Question | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('status', 'published')
    .eq('public_visibility', true)
    .eq('featured', true)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
  assertNoError(error)
  const question = data?.[0]
  if (!question) return null

  const [categoriesById, relatedPublication] = await Promise.all([
    getCategoryMap([question.category_id]),
    question.related_publication_id
      ? supabase
          .from('publications')
          .select('title,slug,description')
          .eq('id', question.related_publication_id)
          .eq('status', 'published')
          .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ])
  assertNoError(relatedPublication.error)

  return {
    ...question,
    category: categoriesById.get(question.category_id) ?? null,
    relatedPublication: relatedPublication.data,
  }
}

export function getFeaturedQuestion(launch?: LaunchOverride): Promise<Question | null> {
  return withContentFallback('featured question', () => loadFeaturedQuestion(launch), null)
}

async function loadQuestionPage({
  page = 1,
  categorySlug,
  query,
  launch,
}: {
  page?: number
  categorySlug?: string
  query?: string
  launch?: LaunchOverride
} = {}): Promise<PageResult<Question>> {
  const supabase = createPublicSupabaseClient()
  const safePage = Math.max(1, Math.floor(page))
  const from = (safePage - 1) * pageSize
  const to = from + pageSize - 1
  let request = supabase
    .from('questions')
    .select('*', { count: 'exact' })
    .eq('status', 'published')
    .eq('public_visibility', true)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })

  if (categorySlug) {
    const { data: category, error } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .eq('active', true)
      .maybeSingle()
    assertNoError(error)
    if (!category) {
      return { items: [], page: safePage, pageSize, total: 0, totalPages: 0 }
    }
    request = request.eq('category_id', category.id)
  }

  const cleanQuery = query?.trim().replace(/[\\%_]/g, '\\$&')
  if (cleanQuery) request = request.ilike('title', `%${cleanQuery}%`)

  const { data, error, count } = await request.range(from, to)
  assertNoError(error)
  const rows = data ?? []
  const publicationIds = unique(rows.map((item) => item.related_publication_id))
  const [categoriesById, publicationsResult] = await Promise.all([
    getCategoryMap(unique(rows.map((item) => item.category_id))),
    publicationIds.length
      ? supabase
          .from('publications')
          .select('id,title,slug,description')
          .in('id', publicationIds)
          .eq('status', 'published')
          .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
      : Promise.resolve({ data: [], error: null }),
  ])
  assertNoError(publicationsResult.error)

  const publicationsById = new Map(
    (publicationsResult.data ?? []).map((item) => [item.id, item]),
  )
  const total = count ?? 0
  const totalPages = Math.ceil(total / pageSize)
  if (safePage > Math.max(1, totalPages)) {
    return loadQuestionPage({ page: Math.max(1, totalPages), categorySlug, query, launch })
  }

  return {
    items: rows.map((item) => ({
      ...item,
      category: categoriesById.get(item.category_id) ?? null,
      relatedPublication: item.related_publication_id
        ? publicationsById.get(item.related_publication_id) ?? null
        : null,
    })),
    page: safePage,
    pageSize,
    total,
    totalPages,
  }
}

export function getQuestionPage(options: {
  page?: number
  categorySlug?: string
  query?: string
  launch?: LaunchOverride
} = {}): Promise<PageResult<Question>> {
  const page = Math.max(1, Math.floor(options.page ?? 1))
  return withContentFallback('questions', () => loadQuestionPage(options), {
    items: [],
    page,
    pageSize,
    total: 0,
    totalPages: 0,
  })
}

async function loadQuestion(slug: string, launch?: LaunchOverride): Promise<Question | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .eq('public_visibility', true)
    .maybeSingle()
  assertNoError(error)
  if (!data) return null

  const [categoriesById, relatedPublication] = await Promise.all([
    getCategoryMap([data.category_id]),
    data.related_publication_id
      ? supabase
          .from('publications')
          .select('title,slug,description')
          .eq('id', data.related_publication_id)
          .eq('status', 'published')
          .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ])
  assertNoError(relatedPublication.error)

  return {
    ...data,
    category: categoriesById.get(data.category_id) ?? null,
    relatedPublication: relatedPublication.data,
  }
}

export const getQuestion = cache((slug: string, launch?: LaunchOverride): Promise<Question | null> =>
  withContentFallback(`question "${slug}"`, () => loadQuestion(slug, launch), null),
)

async function loadRelatedQuestions(categoryId: string | null, excludedId: string) {
  if (!categoryId) return []

  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('category_id', categoryId)
    .eq('status', 'published')
    .eq('public_visibility', true)
    .neq('id', excludedId)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(3)
  assertNoError(error)

  const rows = data ?? []
  const categoriesById = await getCategoryMap(unique(rows.map((item) => item.category_id)))
  return rows.map((item) => ({
    ...item,
    category: categoriesById.get(item.category_id) ?? null,
    relatedPublication: null,
  }))
}

export function getRelatedQuestions(categoryId: string | null, excludedId: string) {
  return withContentFallback(
    'related questions',
    () => loadRelatedQuestions(categoryId, excludedId),
    [],
  )
}

async function loadFeaturedPublication(launch?: LaunchOverride): Promise<Publication | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('publications')
    .select(publicationColumns)
    .eq('status', 'published')
    .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
    .order('featured', { ascending: false })
    .order('publication_date', { ascending: false })
    .limit(1)
  assertNoError(error)
  const row = data?.[0]
  if (!row) return null
  return (await addPublicationUrls([row]))[0] ?? null
}

export function getFeaturedPublication(launch?: LaunchOverride): Promise<Publication | null> {
  return withContentFallback('featured publication', () => loadFeaturedPublication(launch), null)
}

async function loadRecentPublications(limit = 3, launch?: LaunchOverride): Promise<Publication[]> {
  const safeLimit = Math.min(12, Math.max(1, Math.floor(limit)))
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('publications')
    .select(publicationColumns)
    .eq('status', 'published')
    .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
    .order('publication_date', { ascending: false })
    .limit(safeLimit)
  assertNoError(error)
  return addPublicationUrls(data ?? [])
}

export function getRecentPublications(limit = 3, launch?: LaunchOverride): Promise<Publication[]> {
  return withContentFallback(
    'recent publications',
    () => loadRecentPublications(limit, launch),
    [],
  )
}

async function loadPublicationPage({
  page = 1,
  categorySlug,
  query,
  launch,
}: {
  page?: number
  categorySlug?: string
  query?: string
  launch?: LaunchOverride
} = {}): Promise<PageResult<Publication>> {
  const supabase = createPublicSupabaseClient()
  const safePage = Math.max(1, Math.floor(page))
  const from = (safePage - 1) * pageSize
  const to = from + pageSize - 1
  let request = supabase
    .from('publications')
    .select(publicationColumns, { count: 'exact' })
    .eq('status', 'published')
    .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
    .order('featured', { ascending: false })
    .order('publication_date', { ascending: false })

  if (categorySlug) {
    const { data: category, error } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .eq('active', true)
      .maybeSingle()
    assertNoError(error)
    if (!category) {
      return { items: [], page: safePage, pageSize, total: 0, totalPages: 0 }
    }
    request = request.eq('category_id', category.id)
  }

  const cleanQuery = query?.trim().replace(/[\\%_]/g, '\\$&')
  if (cleanQuery) request = request.ilike('title', `%${cleanQuery}%`)

  const { data, error, count } = await request.range(from, to)
  assertNoError(error)
  const rows = data ?? []
  const total = count ?? 0
  const totalPages = Math.ceil(total / pageSize)
  if (safePage > Math.max(1, totalPages)) {
    return loadPublicationPage({ page: Math.max(1, totalPages), categorySlug, query, launch })
  }

  return {
    items: await addPublicationUrls(rows),
    page: safePage,
    pageSize,
    total,
    totalPages,
  }
}

export function getPublicationPage(options: {
  page?: number
  categorySlug?: string
  query?: string
  launch?: LaunchOverride
} = {}): Promise<PageResult<Publication>> {
  const page = Math.max(1, Math.floor(options.page ?? 1))
  return withContentFallback('publications', () => loadPublicationPage(options), {
    items: [],
    page,
    pageSize,
    total: 0,
    totalPages: 0,
  })
}

async function loadPublication(slug: string, launch?: LaunchOverride): Promise<Publication | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('publications')
    .select(publicationColumns)
    .eq('slug', slug)
    .eq('status', 'published')
    .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
    .maybeSingle()
  assertNoError(error)
  if (!data) return null

  const [basePublication, referenceResult, relationResult] = await Promise.all([
    addPublicationUrls([data]),
    supabase
      .from('publication_references')
      .select('*')
      .eq('publication_id', data.id)
      .order('created_at'),
    supabase
      .from('publication_related_publications')
      .select('related_publication_id,display_order')
      .eq('publication_id', data.id)
      .order('display_order'),
  ])
  assertNoError(referenceResult.error)
  assertNoError(relationResult.error)

  const relationRows = relationResult.data ?? []
  const relatedIds = unique(relationRows.map((item) => item.related_publication_id))
  let relatedById = new Map<string, PublicationSummary>()
  if (relatedIds.length) {
    const { data: relatedRows, error: relatedError } = await supabase
      .from('publications')
      .select('id,title,slug,description,issue_number,publication_date,reading_time,cover_path')
      .in('id', relatedIds)
      .eq('status', 'published')
      .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
    assertNoError(relatedError)

    const coverUrls = await getSignedStorageUrls(
      (relatedRows ?? []).map((item) => item.cover_path),
    )
    const related = (relatedRows ?? []).map((item) => ({
      ...item,
      coverUrl: coverUrls.get(item.cover_path) ?? null,
    }))
    relatedById = new Map(related.map((item) => [item.id, item]))
  }

  const publication = basePublication[0]
  if (!publication) return null
  return {
    ...publication,
    pdfUrl: data.pdf_path
      ? `/publications/${encodeURIComponent(data.slug)}/download`
      : null,
    references: referenceResult.data ?? [],
    relatedPublications: relationRows
      .map((item) => relatedById.get(item.related_publication_id))
      .filter((item): item is PublicationSummary => Boolean(item)),
  }
}

export const getPublication = cache((slug: string, launch?: LaunchOverride): Promise<Publication | null> =>
  withContentFallback(`publication "${slug}"`, () => loadPublication(slug, launch), null),
)
