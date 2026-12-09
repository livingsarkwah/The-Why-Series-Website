'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'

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

function text(formData: FormData, key: string, maxLength: number) {
  const raw = formData.get(key)
  if (typeof raw !== 'string') return ''
  const value = raw.trim()
  if (value.length > maxLength) redirect('/editor?error=field-too-long')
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

function isOneOf<T extends readonly string[]>(
  value: string,
  options: T,
): value is T[number] {
  return options.some((option) => option === value)
}

function fail(action: string, message: string): never {
  console.error(`${action} failed:`, message)
  redirect('/editor?error=save-failed')
}

function finish(action: string) {
  revalidatePath('/editor')
  revalidatePath('/')
  revalidatePath('/explore')
  revalidatePath('/publications')
  redirect(`/editor?notice=${encodeURIComponent(action)}`)
}

async function requireEditor() {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data.claims) redirect('/editor/login')

  const { data: isEditor, error: roleError } = await supabase.rpc('is_editor')
  if (roleError) throw new Error(`Could not verify editorial access: ${roleError.message}`)
  if (!isEditor) redirect('/editor/login')
  return supabase
}

export async function signInEditor(
  _: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  if (!email || !password || email.length > 200 || password.length > 1024) {
    return { error: 'Enter valid sign-in details.' }
  }

  const supabase = await createServerSupabaseClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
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
  const id = text(formData, 'id', 128)
  const name = text(formData, 'name', 120)
  const slug = slugify(text(formData, 'slug', 160) || name)
  const description = text(formData, 'description', 1000)
  const imageMediaId = text(formData, 'image_media_id', 128) || null
  const orderValue = Number(text(formData, 'display_order', 8) || '0')
  if (!name || !slug || !Number.isSafeInteger(orderValue)) {
    redirect('/editor?error=invalid-category')
  }

  const values = {
    name,
    slug,
    description,
    display_order: orderValue,
    active: formData.get('active') === 'on',
    image_media_id: imageMediaId,
  }
  const result = id
    ? await supabase.from('categories').update(values).eq('id', id).select('id').maybeSingle()
    : await supabase.from('categories').insert(values).select('id').maybeSingle()
  if (result.error) fail('Saving category', result.error.message)
  if (!result.data) fail('Saving category', 'No matching record was updated')
  finish('category-saved')
}

export async function saveQuestion(formData: FormData) {
  const supabase = await requireEditor()
  const id = text(formData, 'id', 128)
  const title = text(formData, 'title', 240)
  const slug = slugify(text(formData, 'slug', 200) || title)
  const introduction = text(formData, 'introduction', 4000)
  const categoryId = text(formData, 'category_id', 128)
  const status = text(formData, 'status', 20)
  const relatedPublicationId = text(formData, 'related_publication_id', 128) || null
  if (!title || !slug || !introduction || !categoryId || !isOneOf(status, questionStatuses)) {
    redirect('/editor?error=invalid-question')
  }

  const values = {
    title,
    slug,
    introduction,
    category_id: categoryId,
    status,
    public_visibility: formData.get('public_visibility') === 'on',
    featured: formData.get('featured') === 'on',
    related_publication_id: relatedPublicationId,
  }
  const result = id
    ? await supabase.from('questions').update(values).eq('id', id).select('id').maybeSingle()
    : await supabase.from('questions').insert(values).select('id').maybeSingle()
  if (result.error) fail('Saving question', result.error.message)
  if (!result.data) fail('Saving question', 'No matching record was updated')
  finish('question-saved')
}

export async function savePublication(formData: FormData) {
  const supabase = await requireEditor()
  const id = text(formData, 'id', 128)
  const title = text(formData, 'title', 240)
  const slug = slugify(text(formData, 'slug', 200) || title)
  const subtitle = text(formData, 'subtitle', 300)
  const description = text(formData, 'description', 4000)
  const categoryId = text(formData, 'category_id', 128)
  const issueNumber = text(formData, 'issue_number', 80)
  const publicationDate = text(formData, 'publication_date', 10)
  const readingTime = Number(text(formData, 'reading_time', 5))
  const status = text(formData, 'status', 20)
  const coverMediaId = text(formData, 'cover_media_id', 128) || null
  const pdfMediaId = text(formData, 'pdf_media_id', 128) || null
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(publicationDate)
  if (
    !title ||
    !slug ||
    !description ||
    !categoryId ||
    !issueNumber ||
    !validDate ||
    !Number.isSafeInteger(readingTime) ||
    readingTime < 1 ||
    !isOneOf(status, publicationStatuses) ||
    (status === 'published' && !coverMediaId)
  ) {
    redirect('/editor?error=invalid-publication')
  }

  const values = {
    title,
    slug,
    subtitle: subtitle || null,
    description,
    category_id: categoryId,
    issue_number: issueNumber,
    publication_date: publicationDate,
    reading_time: readingTime,
    status,
    featured: formData.get('featured') === 'on',
    cover_media_id: coverMediaId,
    pdf_media_id: pdfMediaId,
  }
  const result = id
    ? await supabase.from('publications').update(values).eq('id', id).select('id').maybeSingle()
    : await supabase.from('publications').insert(values).select('id').maybeSingle()
  if (result.error) fail('Saving publication', result.error.message)
  if (!result.data) fail('Saving publication', 'No matching record was updated')
  finish('publication-saved')
}

export async function uploadMedia(formData: FormData) {
  const supabase = await requireEditor()
  const file = formData.get('file')
  const alt = text(formData, 'alt', 500)
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
  if (!(file instanceof File) || file.size === 0 || !allowedTypes.has(file.type)) {
    redirect('/editor?error=invalid-file')
  }
  if (file.size > 25 * 1024 * 1024) redirect('/editor?error=file-too-large')

  const fileName = file.name.replace(/[^A-Za-z0-9._-]/g, '-').replace(/-+/g, '-')
  const storagePath = `${crypto.randomUUID()}/${fileName}`
  const { error: uploadError } = await supabase.storage
    .from('content-media')
    .upload(storagePath, file, { contentType: file.type, upsert: false })
  if (uploadError) fail('Uploading media', uploadError.message)

  const { error: mediaError } = await supabase.from('media').insert({
    storage_path: storagePath,
    file_name: fileName,
    content_type: file.type,
    alt,
  })
  if (mediaError) {
    const { error: cleanupError } = await supabase.storage
      .from('content-media')
      .remove([storagePath])
    if (cleanupError) {
      console.error('Failed to clean up an unregistered media upload:', cleanupError.message)
    }
    fail('Registering media', mediaError.message)
  }
  finish('media-uploaded')
}

export async function addPublicationPage(formData: FormData) {
  const supabase = await requireEditor()
  const publicationId = text(formData, 'publication_id', 128)
  const mediaId = text(formData, 'media_id', 128)
  const alt = text(formData, 'alt', 500)
  const caption = text(formData, 'caption', 1000)
  const contentsLabel = text(formData, 'contents_label', 160)
  const displayOrder = Number(text(formData, 'display_order', 8))
  if (!publicationId || !mediaId || !alt || !Number.isSafeInteger(displayOrder) || displayOrder < 0) {
    redirect('/editor?error=invalid-page')
  }

  const { error } = await supabase.from('publication_pages').insert({
    publication_id: publicationId,
    media_id: mediaId,
    alt,
    caption: caption || null,
    contents_label: contentsLabel || null,
    display_order: displayOrder,
  })
  if (error) fail('Adding publication page', error.message)
  finish('page-added')
}

export async function deletePublicationPage(formData: FormData) {
  const supabase = await requireEditor()
  const id = text(formData, 'id', 128)
  if (!id) redirect('/editor?error=invalid-page')
  const { data, error } = await supabase
    .from('publication_pages')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error) fail('Deleting publication page', error.message)
  if (!data) fail('Deleting publication page', 'No matching page was deleted')
  finish('page-removed')
}

export async function addContributor(formData: FormData) {
  const supabase = await requireEditor()
  const publicationId = text(formData, 'publication_id', 128)
  const name = text(formData, 'name', 160)
  const role = text(formData, 'role', 160)
  const displayOrder = Number(text(formData, 'display_order', 8) || '0')
  if (!publicationId || !name || !Number.isSafeInteger(displayOrder) || displayOrder < 0) {
    redirect('/editor?error=invalid-contributor')
  }
  const { error } = await supabase.from('publication_contributors').insert({
    publication_id: publicationId,
    name,
    role,
    display_order: displayOrder,
  })
  if (error) fail('Adding contributor', error.message)
  finish('contributor-added')
}

export async function addReference(formData: FormData) {
  const supabase = await requireEditor()
  const title = text(formData, 'title', 300)
  const publicationId = text(formData, 'publication_id', 128)
  const sourceType = text(formData, 'source_type', 30)
  const url = text(formData, 'url', 2000)
  const editorialNotes = text(formData, 'editorial_notes', 2000)
  if (!title || !publicationId || !isOneOf(sourceType, referenceTypes)) {
    redirect('/editor?error=invalid-reference')
  }
  if (url && !/^https?:\/\//i.test(url)) redirect('/editor?error=invalid-reference-url')

  const { data: reference, error } = await supabase.from('publication_references').insert({
    title,
    publication_id: publicationId,
    source_type: sourceType,
    author_or_institution: text(formData, 'author_or_institution', 300) || null,
    book_or_publication_title: text(formData, 'book_or_publication_title', 300) || null,
    chapter: text(formData, 'chapter', 120) || null,
    page: text(formData, 'page', 80) || null,
    volume: text(formData, 'volume', 80) || null,
    url: url || null,
  }).select('id').single()
  if (error) fail('Adding reference', error.message)
  if (editorialNotes) {
    const { error: noteError } = await supabase.from('reference_editorial_notes').insert({
      reference_id: reference.id,
      editorial_notes: editorialNotes,
    })
    if (noteError) {
      const { error: cleanupError } = await supabase
        .from('publication_references')
        .delete()
        .eq('id', reference.id)
      if (cleanupError) {
        console.error('Failed to clean up a reference without its private notes:', cleanupError.message)
      }
      fail('Saving private reference notes', noteError.message)
    }
  }
  finish('reference-added')
}

export async function updateQuestionSubmission(formData: FormData) {
  const supabase = await requireEditor()
  const id = text(formData, 'id', 128)
  const status = text(formData, 'status', 30)
  const editorialNotes = text(formData, 'editorial_notes', 4000)
  const convertedQuestionId = text(formData, 'converted_question_id', 128) || null
  if (!id || !isOneOf(status, questionSubmissionStatuses)) {
    redirect('/editor?error=invalid-submission')
  }
  const { data, error } = await supabase
    .from('question_submissions')
    .update({
      status,
      editorial_notes: editorialNotes || null,
      converted_question_id: convertedQuestionId,
    })
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error) fail('Updating question submission', error.message)
  if (!data) fail('Updating question submission', 'No matching submission was updated')
  finish('submission-updated')
}

export async function updateContactSubmission(formData: FormData) {
  const supabase = await requireEditor()
  const id = text(formData, 'id', 128)
  const status = text(formData, 'status', 30)
  if (!id || !isOneOf(status, contactStatuses)) {
    redirect('/editor?error=invalid-submission')
  }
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
