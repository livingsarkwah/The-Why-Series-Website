'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { Json } from '@/lib/supabase/database.types'
import { isPublicationContentBlock } from '@/lib/publication-content'

export type LoginState = { error?: string }

const questionStatuses = ['draft', 'published', 'archived'] as const
const publicationStatuses = ['draft', 'published', 'archived'] as const
const questionSubmissionStatuses = [
  'pending',
  'under-review',
  'accepted',
  'rejected',
  'converted',
  'archived',
] as const
const contactStatuses = ['new', 'read', 'replied', 'archived'] as const
const referenceTypes = ['book', 'journal', 'website', 'manuscript', 'other'] as const
const uuidPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
const maxUploadBytes = 24 * 1024 * 1024

function invalid(code: string): never {
  redirect(`/editor?error=${encodeURIComponent(code)}`)
}

function text(formData: FormData, key: string, maxLength: number) {
  const raw = formData.get(key)
  if (raw === null) return ''
  if (typeof raw !== 'string') invalid('invalid-field')
  const value = raw.trim()
  if (value.length > maxLength) invalid('field-too-long')
  return value
}

function slugify(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function isOneOf<T extends readonly string[]>(value: string, options: T): value is T[number] {
  return options.some((option) => option === value)
}

function uuid(formData: FormData, key: string): string
function uuid(formData: FormData, key: string, optional: true): string | null
function uuid(formData: FormData, key: string, optional = false): string | null {
  const value = text(formData, key, 36)
  if (!value && optional) return null
  if (!uuidPattern.test(value)) invalid('invalid-id')
  return value
}

function checked(formData: FormData, key: string) {
  const value = formData.get(key)
  if (value === null) return false
  if (value !== 'on') invalid('invalid-field')
  return true
}

function fail(action: string, message: string): never {
  console.error(`${action} failed:`, message)
  redirect('/editor?error=save-failed')
}

function finish(action: string, paths: string[] = []) {
  for (const path of ['/editor', '/', '/explore', '/publications']) {
    revalidatePath(path)
  }
  for (const path of paths) revalidatePath(path)
  redirect(`/editor?notice=${encodeURIComponent(action)}`)
}

async function requireEditor() {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims?.sub) redirect('/editor/login')

  const { data: isEditor, error: roleError } = await supabase.rpc('is_editor')
  if (roleError) throw new Error(`Could not verify editorial access: ${roleError.message}`)
  if (!isEditor) redirect('/editor/login')
  return supabase
}

function isJson(value: unknown, depth = 0): value is Json {
  if (depth > 32) return false
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return true
  }
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.every((item) => isJson(item, depth + 1))
  if (typeof value === 'object') {
    return Object.values(value).every((item) => isJson(item, depth + 1))
  }
  return false
}

function parseJsonArray(raw: string, errorCode: string): Json[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw || '[]')
  } catch {
    invalid(errorCode)
  }
  if (!Array.isArray(parsed) || !parsed.every((item) => isJson(item))) {
    invalid(errorCode)
  }
  return parsed
}

function parseContent(raw: string): Json[] {
  const content = parseJsonArray(raw, 'invalid-content')
  if (!content.every(isPublicationContentBlock)) invalid('invalid-content')
  return content
}

function parseContributors(raw: string): Json[] {
  const contributors = parseJsonArray(raw, 'invalid-contributors')
  if (
    !contributors.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        !Array.isArray(item) &&
        typeof item.name === 'string' &&
        item.name.trim().length > 0 &&
        item.name.trim().length <= 240 &&
        (item.role === undefined ||
          item.role === null ||
          (typeof item.role === 'string' && item.role.length <= 120)),
    )
  ) {
    invalid('invalid-contributors')
  }
  return contributors
}

function getUpload(formData: FormData, key: string, kind: 'image' | 'pdf') {
  const entry = formData.get(key)
  if (entry === null) return null
  if (!(entry instanceof File)) invalid('invalid-file')
  if (entry.size === 0) return null
  if (entry.size > maxUploadBytes) invalid('file-too-large')

  const allowedTypes =
    kind === 'image'
      ? new Set(['image/jpeg', 'image/png', 'image/webp'])
      : new Set(['application/pdf'])
  if (!allowedTypes.has(entry.type)) invalid('invalid-file')
  return entry
}

function safeFilename(filename: string) {
  const basename = filename.split(/[\\/]/).pop() ?? ''
  return (
    basename
      .replace(/[^A-Za-z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .slice(-120) || 'file'
  )
}

async function uploadPublicationFile(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  file: File,
) {
  const path = `cms/${crypto.randomUUID()}-${safeFilename(file.name)}`
  const { error } = await supabase.storage
    .from('publication-files')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (error) fail('Uploading publication file', error.message)
  return path
}

async function removeUploadedFiles(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  paths: string[],
) {
  if (!paths.length) return
  const { error } = await supabase.storage.from('publication-files').remove(paths)
  if (error) {
    console.error('Could not clean up unlinked publication files:', error.message)
  }
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}

export async function signInEditor(_: LoginState, formData: FormData): Promise<LoginState> {
  const emailEntry = formData.get('email')
  const passwordEntry = formData.get('password')
  if (
    typeof emailEntry !== 'string' ||
    typeof passwordEntry !== 'string' ||
    !emailEntry.trim() ||
    !passwordEntry ||
    emailEntry.length > 200 ||
    passwordEntry.length > 1024
  ) {
    return { error: 'Enter valid sign-in details.' }
  }

  const supabase = await createServerSupabaseClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: emailEntry.trim(),
    password: passwordEntry,
  })

  if (signInError) {
    console.error('Editorial sign-in failed:', signInError.code)
    return { error: 'Sign-in failed. Check your credentials and try again.' }
  }

  const { data: isEditor, error: roleError } = await supabase.rpc('is_editor')
  if (roleError || !isEditor) {
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) console.error('Editorial sign-out failed:', signOutError.message)
    if (roleError) console.error('Editorial role check failed:', roleError.message)
    return { error: 'This account does not have editorial access.' }
  }

  redirect('/editor')
}

export async function signOutEditor() {
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signOut()
  if (error) console.error('Editorial sign-out failed:', error.message)
  redirect('/editor/login')
}

export async function saveCategory(formData: FormData) {
  const supabase = await requireEditor()
  const id = uuid(formData, 'id', true)
  const name = text(formData, 'name', 120)
  const slug = slugify(text(formData, 'slug', 160) || name)
  const description = text(formData, 'description', 1000)
  const displayOrder = Number(text(formData, 'display_order', 8) || '0')
  if (!name || !slug || !description || !Number.isSafeInteger(displayOrder) || displayOrder < 0) {
    invalid('invalid-category')
  }

  if (id) {
    const { data, error } = await supabase
      .from('categories')
      .select('slug')
      .eq('id', id)
      .maybeSingle()
    if (error) fail('Loading category', error.message)
    if (!data) invalid('category-not-found')
  }

  const values = {
    name,
    slug,
    description,
    display_order: displayOrder,
    active: checked(formData, 'active'),
  }
  const result = id
    ? await supabase.from('categories').update(values).eq('id', id).select('id').maybeSingle()
    : await supabase.from('categories').insert(values).select('id').maybeSingle()
  if (result.error) fail('Saving category', result.error.message)
  if (!result.data) fail('Saving category', 'No category was saved')
  finish('category-saved')
}

export async function saveQuestion(formData: FormData) {
  const supabase = await requireEditor()
  const id = uuid(formData, 'id', true)
  const title = text(formData, 'title', 240)
  const slug = slugify(text(formData, 'slug', 200) || title)
  const introduction = text(formData, 'introduction', 4000)
  const categoryId = uuid(formData, 'category_id')
  const status = text(formData, 'status', 20)
  const relatedPublicationId = uuid(formData, 'related_publication_id', true)
  if (!title || !slug || !introduction || !isOneOf(status, questionStatuses)) {
    invalid('invalid-question')
  }

  let previousSlug: string | null = null
  if (id) {
    const { data, error } = await supabase
      .from('questions')
      .select('slug')
      .eq('id', id)
      .maybeSingle()
    if (error) fail('Loading question', error.message)
    if (!data) invalid('question-not-found')
    previousSlug = data.slug
  }

  const values = {
    title,
    slug,
    introduction,
    category_id: categoryId,
    status,
    public_visibility: checked(formData, 'public_visibility'),
    featured: checked(formData, 'featured'),
    related_publication_id: relatedPublicationId,
  }
  const result = id
    ? await supabase.from('questions').update(values).eq('id', id).select('id').maybeSingle()
    : await supabase.from('questions').insert(values).select('id').maybeSingle()
  if (result.error) fail('Saving question', result.error.message)
  if (!result.data) fail('Saving question', 'No question was saved')
  finish('question-saved', [
    ...(previousSlug ? [`/explore/${previousSlug}`] : []),
    `/explore/${slug}`,
  ])
}

export async function convertQuestionSubmission(formData: FormData) {
  const supabase = await requireEditor()
  const submissionId = uuid(formData, 'submission_id')
  const categoryId = uuid(formData, 'category_id')
  const { data: submission, error: submissionError } = await supabase
    .from('question_submissions')
    .select('id,question,status')
    .eq('id', submissionId)
    .maybeSingle()
  if (submissionError) fail('Loading question submission', submissionError.message)
  if (!submission) invalid('submission-not-found')

  const { data: existingQuestion, error: existingError } = await supabase
    .from('questions')
    .select('id,slug')
    .eq('origin_submission_id', submissionId)
    .maybeSingle()
  if (existingError) fail('Checking converted question', existingError.message)
  if (existingQuestion) {
    if (submission.status !== 'converted') {
      const { error } = await supabase
        .from('question_submissions')
        .update({ status: 'converted' })
        .eq('id', submissionId)
      if (error) fail('Updating question submission', error.message)
    }
    finish('submission-converted', [`/explore/${existingQuestion.slug}`])
  }

  const title = text(formData, 'title', 240) || submission.question
  const slug = slugify(text(formData, 'slug', 200) || title)
  const introduction = text(formData, 'introduction', 4000) || submission.question
  if (!title || !slug || !introduction) invalid('invalid-question')

  const { data: question, error: questionError } = await supabase
    .from('questions')
    .insert({
      title,
      slug,
      introduction,
      category_id: categoryId,
      status: 'draft',
      public_visibility: false,
      featured: false,
      origin_submission_id: submissionId,
    })
    .select('id,slug')
    .single()
  if (questionError) fail('Creating draft question', questionError.message)

  const { data: updatedSubmission, error: updateError } = await supabase
    .from('question_submissions')
    .update({ status: 'converted' })
    .eq('id', submissionId)
    .select('id')
    .maybeSingle()
  if (updateError || !updatedSubmission) {
    const { error: cleanupError } = await supabase.from('questions').delete().eq('id', question.id)
    if (cleanupError) {
      console.error(
        'Could not remove a draft after submission conversion failed:',
        cleanupError.message,
      )
    }
    fail('Converting question submission', updateError?.message ?? 'Submission no longer exists')
  }

  finish('submission-converted', [`/explore/${question.slug}`])
}

export async function updateQuestionSubmission(formData: FormData) {
  const supabase = await requireEditor()
  const id = uuid(formData, 'id')
  const status = text(formData, 'status', 30)
  const editorialNotes = text(formData, 'editorial_notes', 4000)
  if (!isOneOf(status, questionSubmissionStatuses)) invalid('invalid-submission')

  if (status === 'converted') {
    const { data: linkedQuestion, error } = await supabase
      .from('questions')
      .select('id')
      .eq('origin_submission_id', id)
      .maybeSingle()
    if (error) fail('Checking converted question', error.message)
    if (!linkedQuestion) invalid('convert-submission-first')
  }

  const { data, error } = await supabase
    .from('question_submissions')
    .update({ status, editorial_notes: editorialNotes || null })
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error) fail('Updating question submission', error.message)
  if (!data) fail('Updating question submission', 'No matching submission was updated')
  finish('submission-updated')
}

export async function updateContactSubmission(formData: FormData) {
  const supabase = await requireEditor()
  const id = uuid(formData, 'id')
  const status = text(formData, 'status', 30)
  if (!isOneOf(status, contactStatuses)) invalid('invalid-submission')

  const { data, error } = await supabase
    .from('contact_submissions')
    .update({ status })
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error) fail('Updating contact submission', error.message)
  if (!data) fail('Updating contact submission', 'No matching submission was updated')
  finish('submission-updated')
}

export async function savePublication(formData: FormData) {
  const supabase = await requireEditor()
  const id = uuid(formData, 'id', true)
  const title = text(formData, 'title', 240)
  const slug = slugify(text(formData, 'slug', 200) || title)
  const subtitle = text(formData, 'subtitle', 300)
  const description = text(formData, 'description', 4000)
  const categoryId = uuid(formData, 'category_id')
  const issueNumber = text(formData, 'issue_number', 80)
  const publicationDate = text(formData, 'publication_date', 10)
  const readingTime = Number(text(formData, 'reading_time', 5))
  const status = text(formData, 'status', 20)
  const author = text(formData, 'author_or_contributor', 240)
  const contributors = parseContributors(text(formData, 'contributors', 40000))
  const content = parseContent(text(formData, 'content', 500000))
  const coverFile = getUpload(formData, 'cover_file', 'image')
  const pdfFile = getUpload(formData, 'pdf_file', 'pdf')
  if ((coverFile?.size ?? 0) + (pdfFile?.size ?? 0) > maxUploadBytes) {
    invalid('files-too-large')
  }

  if (
    !title ||
    !slug ||
    !description ||
    !issueNumber ||
    !validDate(publicationDate) ||
    !Number.isSafeInteger(readingTime) ||
    readingTime < 1 ||
    !isOneOf(status, publicationStatuses)
  ) {
    invalid('invalid-publication')
  }

  let existing: { slug: string; cover_path: string; pdf_path: string | null } | null = null
  if (id) {
    const { data, error } = await supabase
      .from('publications')
      .select('slug,cover_path,pdf_path')
      .eq('id', id)
      .maybeSingle()
    if (error) fail('Loading publication', error.message)
    if (!data) invalid('publication-not-found')
    existing = data
  }

  if (!coverFile && !existing?.cover_path) invalid('cover-required')
  if (status === 'published' && !pdfFile && !existing?.pdf_path) {
    invalid('pdf-required')
  }

  const uploadedPaths: string[] = []
  const uploadedCover = coverFile ? await uploadPublicationFile(supabase, coverFile) : null
  if (uploadedCover) uploadedPaths.push(uploadedCover)
  const uploadedPDF = pdfFile ? await uploadPublicationFile(supabase, pdfFile) : null
  if (uploadedPDF) uploadedPaths.push(uploadedPDF)

  const values = {
    title,
    slug,
    subtitle: subtitle || null,
    description,
    category_id: categoryId,
    issue_number: issueNumber,
    publication_date: publicationDate,
    reading_time: readingTime,
    author_or_contributor: author || null,
    contributors,
    featured: checked(formData, 'featured'),
    status,
    cover_path: uploadedCover ?? existing?.cover_path ?? '',
    pdf_path: uploadedPDF ?? existing?.pdf_path ?? null,
    content,
  }

  const result = id
    ? await supabase.from('publications').update(values).eq('id', id).select('id').maybeSingle()
    : await supabase.from('publications').insert(values).select('id').maybeSingle()
  if (result.error) {
    await removeUploadedFiles(supabase, uploadedPaths)
    fail('Saving publication', result.error.message)
  }
  if (!result.data) {
    await removeUploadedFiles(supabase, uploadedPaths)
    fail('Saving publication', 'No publication was saved')
  }

  finish('publication-saved', [
    ...(existing?.slug ? [`/publications/${existing.slug}`] : []),
    `/publications/${slug}`,
  ])
}

export async function addReference(formData: FormData) {
  const supabase = await requireEditor()
  const title = text(formData, 'title', 300)
  const publicationId = uuid(formData, 'publication_id')
  const sourceType = text(formData, 'source_type', 30)
  const url = text(formData, 'url', 2000)
  const editorialNotes = text(formData, 'editorial_notes', 2000)
  if (!title || !isOneOf(sourceType, referenceTypes)) invalid('invalid-reference')
  if (url && !/^https:\/\//i.test(url)) invalid('invalid-reference-url')

  const { data: reference, error } = await supabase
    .from('publication_references')
    .insert({
      title,
      publication_id: publicationId,
      source_type: sourceType,
      author_or_institution: text(formData, 'author_or_institution', 300) || null,
      book_or_publication_title: text(formData, 'book_or_publication_title', 300) || null,
      chapter: text(formData, 'chapter', 120) || null,
      page: text(formData, 'page', 80) || null,
      volume: text(formData, 'volume', 80) || null,
      url: url || null,
    })
    .select('id')
    .single()
  if (error) fail('Adding reference', error.message)

  if (editorialNotes) {
    const { error: noteError } = await supabase
      .from('reference_editorial_notes')
      .insert({ reference_id: reference.id, editorial_notes: editorialNotes })
    if (noteError) {
      const { error: cleanupError } = await supabase
        .from('publication_references')
        .delete()
        .eq('id', reference.id)
      if (cleanupError) {
        console.error(
          'Could not clean up a reference without its private notes:',
          cleanupError.message,
        )
      }
      fail('Saving private reference notes', noteError.message)
    }
  }
  finish('reference-added')
}

export async function addRelatedPublication(formData: FormData) {
  const supabase = await requireEditor()
  const publicationId = uuid(formData, 'publication_id')
  const relatedPublicationId = uuid(formData, 'related_publication_id')
  const displayOrder = Number(text(formData, 'display_order', 8) || '0')
  if (
    publicationId === relatedPublicationId ||
    !Number.isSafeInteger(displayOrder) ||
    displayOrder < 0
  ) {
    invalid('invalid-related-publication')
  }

  const { error } = await supabase.from('publication_related_publications').insert({
    publication_id: publicationId,
    related_publication_id: relatedPublicationId,
    display_order: displayOrder,
  })
  if (error) fail('Adding related publication', error.message)
  finish('related-publication-added')
}

export async function removeRelatedPublication(formData: FormData) {
  const supabase = await requireEditor()
  const publicationId = uuid(formData, 'publication_id')
  const relatedPublicationId = uuid(formData, 'related_publication_id')
  if (publicationId === relatedPublicationId) invalid('invalid-related-publication')

  const { data, error } = await supabase
    .from('publication_related_publications')
    .delete()
    .eq('publication_id', publicationId)
    .eq('related_publication_id', relatedPublicationId)
    .select('publication_id')
    .maybeSingle()
  if (error) fail('Removing related publication', error.message)
  if (!data) fail('Removing related publication', 'No matching relationship was removed')
  finish('related-publication-removed')
}
