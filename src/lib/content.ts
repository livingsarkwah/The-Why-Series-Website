import { createPublicSupabaseClient } from '@/lib/supabase/server'
import type {
  Category,
  Media,
  PageResult,
  Publication,
  PublicationPage,
  PublicationRow,
  Question,
} from '@/lib/supabase/database.types'

const pageSize = 12

function assertNoError(error: { message: string } | null) {
  if (error) throw new Error(`Supabase content query failed: ${error.message}`)
}

function unique(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))]
}

async function getMediaMap(ids: string[]) {
  const mediaById = new Map<string, Media>()
  if (ids.length === 0) return mediaById

  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase.from('media').select('*').in('id', ids)
  assertNoError(error)

  for (const media of data ?? []) {
    const url = supabase.storage
      .from('content-media')
      .getPublicUrl(media.storage_path).data.publicUrl
    mediaById.set(media.id, { ...media, url })
  }
  return mediaById
}

async function getCategoryMap(ids: string[]) {
  const categoriesById = new Map<string, Category>()
  if (ids.length === 0) return categoriesById

  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase.from('categories').select('*').in('id', ids)
  assertNoError(error)
  const categories = data ?? []
  const imagesById = await getMediaMap(unique(categories.map((category) => category.image_media_id)))
  for (const category of categories) {
    categoriesById.set(category.id, {
      ...category,
      image: category.image_media_id ? imagesById.get(category.image_media_id) ?? null : null,
    })
  }
  return categoriesById
}

export async function getCategories() {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('active', true)
    .order('display_order')
    .order('name')
  assertNoError(error)
  return data ?? []
}

export async function getFeaturedQuestion(): Promise<Question | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('status', 'published')
    .eq('public_visibility', true)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
  assertNoError(error)

  const question = data?.[0]
  if (!question) return null

  const [categoriesById, publications] = await Promise.all([
    getCategoryMap([question.category_id]),
    question.related_publication_id
      ? supabase
          .from('publications')
          .select('title,slug,description')
          .eq('id', question.related_publication_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ])
  assertNoError(publications.error)

  return {
    ...question,
    category: categoriesById.get(question.category_id) ?? null,
    relatedPublication: publications.data,
  }
}

export async function getQuestionPage({
  page = 1,
  categorySlug,
  query,
}: {
  page?: number
  categorySlug?: string
  query?: string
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
  const [categoriesById, publicationsResult] = await Promise.all([
    getCategoryMap(unique(rows.map((item) => item.category_id))),
    unique(rows.map((item) => item.related_publication_id)).length
      ? supabase
          .from('publications')
          .select('id,title,slug,description')
          .in('id', unique(rows.map((item) => item.related_publication_id)))
      : Promise.resolve({ data: [], error: null }),
  ])
  assertNoError(publicationsResult.error)
  const publicationsById = new Map(
    (publicationsResult.data ?? []).map((item) => [item.id, item]),
  )
  const total = count ?? 0
  const totalPages = Math.ceil(total / pageSize)
  if (safePage > Math.max(1, totalPages)) {
    return getQuestionPage({ page: Math.max(1, totalPages), categorySlug, query })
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

export async function getQuestion(slug: string): Promise<Question | null> {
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

export async function getRelatedQuestions(
  categoryId: string | null,
  excludedId: string,
) {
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

export async function getFeaturedPublication(): Promise<Publication | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('publications')
    .select('*')
    .eq('status', 'published')
    .order('featured', { ascending: false })
    .order('publication_date', { ascending: false })
    .limit(1)
  assertNoError(error)

  const publication = data?.[0]
  if (!publication) return null
  const [categoriesById, mediaById] = await Promise.all([
    getCategoryMap([publication.category_id]),
    getMediaMap(unique([publication.cover_media_id])),
  ])
  return {
    ...publication,
    category: categoriesById.get(publication.category_id) ?? null,
    cover: publication.cover_media_id
      ? mediaById.get(publication.cover_media_id) ?? null
      : null,
    pdf: null,
    pages: [],
    contributors: [],
    references: [],
  }
}

export async function getPublicationPage({
  page = 1,
  categorySlug,
  query,
}: {
  page?: number
  categorySlug?: string
  query?: string
} = {}): Promise<PageResult<Publication>> {
  const supabase = createPublicSupabaseClient()
  const safePage = Math.max(1, Math.floor(page))
  const from = (safePage - 1) * pageSize
  const to = from + pageSize - 1
  let request = supabase
    .from('publications')
    .select('*', { count: 'exact' })
    .eq('status', 'published')
    .order('featured', { ascending: false })
    .order('publication_date', { ascending: false })

  if (categorySlug) {
    const { data: category, error } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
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
  const [categoriesById, mediaById] = await Promise.all([
    getCategoryMap(unique(rows.map((item) => item.category_id))),
    getMediaMap(unique(rows.map((item) => item.cover_media_id))),
  ])
  const total = count ?? 0
  const totalPages = Math.ceil(total / pageSize)
  if (safePage > Math.max(1, totalPages)) {
    return getPublicationPage({ page: Math.max(1, totalPages), categorySlug, query })
  }

  return {
    items: rows.map((item) => ({
      ...item,
      category: categoriesById.get(item.category_id) ?? null,
      cover: item.cover_media_id ? mediaById.get(item.cover_media_id) ?? null : null,
      pdf: null,
      pages: [],
      contributors: [],
      references: [],
    })),
    page: safePage,
    pageSize,
    total,
    totalPages,
  }
}

export async function getPublication(slug: string): Promise<Publication | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('publications')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
  assertNoError(error)
  if (!data) return null

  const [categoriesById, mediaById, pageRows, contributorRows, referenceRows] = await Promise.all([
    getCategoryMap([data.category_id]),
    getMediaMap(unique([data.cover_media_id, data.pdf_media_id])),
    supabase
      .from('publication_pages')
      .select('*')
      .eq('publication_id', data.id)
      .order('display_order'),
    supabase
      .from('publication_contributors')
      .select('*')
      .eq('publication_id', data.id)
      .order('display_order'),
    supabase
      .from('publication_references')
      .select('*')
      .eq('publication_id', data.id)
      .order('created_at'),
  ])
  assertNoError(pageRows.error)
  assertNoError(contributorRows.error)
  assertNoError(referenceRows.error)

  const pages = pageRows.data ?? []
  const pageMedia = await getMediaMap(pages.map((item) => item.media_id))
  const pageData: PublicationPage[] = pages.map((item) => ({
    ...item,
    image: pageMedia.get(item.media_id) ?? null,
  }))

  return {
    ...data,
    category: categoriesById.get(data.category_id) ?? null,
    cover: data.cover_media_id ? mediaById.get(data.cover_media_id) ?? null : null,
    pdf: data.pdf_media_id ? mediaById.get(data.pdf_media_id) ?? null : null,
    pages: pageData,
    contributors: contributorRows.data ?? [],
    references: referenceRows.data ?? [],
  }
}

export async function getPublicationById(id: string): Promise<PublicationRow | null> {
  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase
    .from('publications')
    .select('*')
    .eq('id', id)
    .eq('status', 'published')
    .maybeSingle()
  assertNoError(error)
  return data
}
