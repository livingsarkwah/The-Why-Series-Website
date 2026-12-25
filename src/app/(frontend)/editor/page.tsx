import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  addReference,
  addRelatedPublication,
  convertQuestionSubmission,
  removeRelatedPublication,
  retryPublicationAnnouncement,
  saveCategory,
  saveQuestion,
  signOutEditor,
  updateContactSubmission,
  updateQuestionSubmission,
} from './actions'
import { PublicationFields } from './PublicationFields'
import { PublicationForm, PublicationSubmitButton } from './PublicationForm'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import type {
  CategoryRow,
  ContactSubmissionRow,
  NewsletterSubscriberRow,
  PublicationRelatedRow,
  PublicationRow,
  QuestionRow,
  QuestionSubmissionRow,
  ReferenceRow,
} from '@/lib/supabase/database.types'

export const dynamic = 'force-dynamic'

const questionStatuses = ['draft', 'published', 'archived'] as const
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

function assertQuery<T>(result: { data: T | null; error: { message: string } | null }) {
  if (result.error) throw new Error(`Editorial data could not be loaded: ${result.error.message}`)
  return result.data ?? []
}

function EditorSelect({
  name,
  label,
  options,
  value,
  required = true,
}: {
  name: string
  label: string
  options: Array<{ value: string; label: string }>
  value?: string | null
  required?: boolean
}) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      <select name={name} defaultValue={value ?? ''} required={required}>
        {options.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function TextField({
  name,
  label,
  value,
  required = false,
  type = 'text',
  maxLength,
}: {
  name: string
  label: string
  value?: string | number | null
  required?: boolean
  type?: string
  maxLength?: number
}) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={value ?? ''}
        required={required}
        maxLength={maxLength}
      />
    </label>
  )
}

function TextArea({
  name,
  label,
  value,
  required = false,
  rows = 3,
  maxLength,
}: {
  name: string
  label: string
  value?: string | null
  required?: boolean
  rows?: number
  maxLength?: number
}) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      <textarea
        name={name}
        defaultValue={value ?? ''}
        required={required}
        rows={rows}
        maxLength={maxLength}
      />
    </label>
  )
}

function FileField({
  name,
  label,
  accept,
  currentPath,
  required = false,
}: {
  name: string
  label: string
  accept: string
  currentPath?: string | null
  required?: boolean
}) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      <input name={name} type="file" accept={accept} required={required} />
      {currentPath && <small>Current file: {currentPath}</small>}
    </label>
  )
}

function Checkbox({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="editor-check">
      <input type="checkbox" name={name} defaultChecked={checked} />
      {label}
    </label>
  )
}

function SaveButton({ children = 'Save changes' }: { children?: string }) {
  return (
    <button type="submit" className="button lime">
      {children}
    </button>
  )
}

function statusMessage(code: string | undefined) {
  const messages: Record<string, string> = {
    'field-too-long': 'One or more fields exceed the allowed length.',
    'invalid-category': 'Check the category name, slug, description, and display order.',
    'invalid-question': 'Check the question title, slug, category, and introduction.',
    'invalid-publication': 'Check the publication details, date, and reading time.',
    'cover-required': 'A cover image is required for every publication.',
    'pdf-required': 'Upload a PDF before publishing this publication.',
    'invalid-content':
      'Check that every publication section uses one of the available block types.',
    'invalid-contributors': 'Each contributor needs a name and a valid role.',
    'invalid-file': 'Choose an image (JPEG, PNG, WebP) or a PDF of the correct type.',
    'file-too-large': 'Each file must be 24 MB or smaller.',
    'files-too-large': 'The combined cover and PDF size must be 24 MB or smaller.',
    'invalid-reference': 'Check the reference details and source type.',
    'invalid-reference-url': 'Reference links must use HTTPS.',
    'invalid-related-publication': 'Choose a different publication and a valid display order.',
    'convert-submission-first':
      'Create a linked draft question before marking this submission converted.',
    'save-failed':
      'The change could not be saved. Check the server log for the specific database error.',
    'publication-email-pending':
      'Publication saved. Some newsletter emails are pending or failed; retry them from the publication below.',
    'publication-announced': 'Publication saved and newsletter announcements were sent.',
    'publication-announcement-retried': 'Pending newsletter announcements were retried.',
  }
  return code
    ? (messages[code] ?? 'That request could not be completed. Check the submitted fields.')
    : ''
}

export default async function EditorialStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>
}) {
  const supabase = await createServerSupabaseClient()
  const { data: claims, error: claimsError } = await supabase.auth.getClaims()
  if (claimsError || !claims?.claims?.sub) redirect('/editor/login')

  const { data: isEditor, error: roleError } = await supabase.rpc('is_editor')
  if (roleError) throw new Error(`Editorial access check failed: ${roleError.message}`)
  if (!isEditor) redirect('/editor/login')

  const [
    categoryResult,
    questionResult,
    originQuestionResult,
    publicationResult,
    questionSubmissionResult,
    contactSubmissionResult,
    relationResult,
    referenceResult,
    referenceNoteResult,
    newsletterResult,
  ] = await Promise.all([
    supabase.from('categories').select('*').order('display_order').limit(200),
    supabase.from('questions').select('*').order('created_at', { ascending: false }).limit(100),
    supabase
      .from('questions')
      .select('id,title,slug,origin_submission_id')
      .not('origin_submission_id', 'is', null),
    supabase
      .from('publications')
      .select('*')
      .order('publication_date', { ascending: false })
      .limit(100),
    supabase
      .from('question_submissions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('contact_submissions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('publication_related_publications').select('*').order('display_order'),
    supabase
      .from('publication_references')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500),
    supabase.from('reference_editorial_notes').select('*').limit(500),
    supabase
      .from('newsletter_subscribers')
      .select('email,subscribed_at,unsubscribed_at,confirmed_at')
      .order('subscribed_at', { ascending: false })
      .limit(200),
  ])
  const categories = assertQuery<CategoryRow[]>(categoryResult)
  const questions = assertQuery<QuestionRow[]>(questionResult)
  const originQuestions =
    assertQuery<Pick<QuestionRow, 'id' | 'title' | 'slug' | 'origin_submission_id'>[]>(
      originQuestionResult,
    )
  const publications = assertQuery<PublicationRow[]>(publicationResult)
  const publicationIds = publications.map((publication) => publication.id)
  const deliveryResult = publicationIds.length
    ? await supabase
        .from('newsletter_publication_deliveries')
        .select('publication_id,status')
        .in('publication_id', publicationIds)
    : { data: [], error: null }
  const deliveryRows = assertQuery(deliveryResult)
  const deliveryCounts = new Map<string, { sent: number; pending: number; failed: number }>()
  for (const delivery of deliveryRows) {
    const counts = deliveryCounts.get(delivery.publication_id) ?? {
      sent: 0,
      pending: 0,
      failed: 0,
    }
    if (delivery.status === 'sent') counts.sent += 1
    if (delivery.status === 'pending') counts.pending += 1
    if (delivery.status === 'failed') counts.failed += 1
    deliveryCounts.set(delivery.publication_id, counts)
  }
  const questionSubmissions = assertQuery<QuestionSubmissionRow[]>(questionSubmissionResult)
  const contactSubmissions = assertQuery<ContactSubmissionRow[]>(contactSubmissionResult)
  const relations = assertQuery<PublicationRelatedRow[]>(relationResult)
  const references = assertQuery<ReferenceRow[]>(referenceResult)
  const referenceNotes = assertQuery(referenceNoteResult)
  const newsletterSubscribers =
    assertQuery<
      Pick<
        NewsletterSubscriberRow,
        'email' | 'subscribed_at' | 'unsubscribed_at' | 'confirmed_at'
      >[]
    >(newsletterResult)
  const params = await searchParams

  const categoryOptions = [
    { value: '', label: 'Choose a category' },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ]
  const publicationOptions = [
    { value: '', label: 'None' },
    ...publications.map((publication) => ({
      value: publication.id,
      label: `${publication.title} · ${publication.status}`,
    })),
  ]
  const questionByOrigin = new Map<
    string,
    Pick<QuestionRow, 'id' | 'title' | 'slug' | 'origin_submission_id'>
  >()
  for (const question of originQuestions) {
    if (question.origin_submission_id) {
      questionByOrigin.set(question.origin_submission_id, question)
    }
  }
  const publicationById = new Map(publications.map((publication) => [publication.id, publication]))
  const notesByReferenceId = new Map(
    referenceNotes.map((note) => [note.reference_id, note.editorial_notes]),
  )
  const currentError = statusMessage(params.error)

  return (
    <main className="editor-shell">
      <header className="editor-topbar">
        <Link href="/" className="brand" aria-label="The Why Series home">
          <Image className="brand-logo" src="/brand-assets/logo-horizontal-green.svg" alt="The Why Series" width={548} height={234} />
        </Link>
        <nav aria-label="Editorial sections">
          <a href="#inbox">Inbox</a>
          <a href="#questions">Questions</a>
          <a href="#publications">Publications</a>
          <a href="#categories">Categories</a>
          <a href="#newsletter">Newsletter</a>
        </nav>
        <form action={signOutEditor}>
          <button className="clear-filter" type="submit">
            Sign out
          </button>
        </form>
      </header>

      <section className="editor-heading">
        <p className="eyebrow">Private editorial workspace</p>
        <h1>
          Editorial
          <br />
          <em>studio.</em>
        </h1>
        <p>Manage the public archive, review submissions, and edit publication content.</p>
      </section>

      {currentError && (
        <p className="form-status error" role="alert">
          {currentError}
        </p>
      )}
      {params.notice && (
        <p className="form-status success" role="status">
          Saved successfully.
        </p>
      )}

      <section id="inbox" className="editor-section">
        <div className="editor-section-heading">
          <p className="eyebrow">Private submissions</p>
          <h2>
            Inbox <span>{questionSubmissions.length + contactSubmissions.length}</span>
          </h2>
        </div>
        <div className="editor-columns">
          <div>
            <h3>Questions</h3>
            {questionSubmissions.map((item) => {
              const convertedQuestion = questionByOrigin.get(item.id)
              const availableStatuses = questionSubmissionStatuses.filter(
                (status) => status !== 'converted' || Boolean(convertedQuestion),
              )
              return (
                <details className="editor-record" key={item.id}>
                  <summary>
                    <span>{item.question}</span>
                    <small>
                      {item.status} · {new Date(item.created_at).toLocaleDateString()}
                    </small>
                  </summary>
                  {item.context && <p>{item.context}</p>}
                  {(item.name || item.email) && (
                    <p>{[item.name, item.email].filter(Boolean).join(' · ')}</p>
                  )}
                  {convertedQuestion && (
                    <p className="editor-muted">
                      Draft question created:{' '}
                      <Link href={`/explore/${convertedQuestion.slug}`}>
                        {convertedQuestion.title}
                      </Link>
                    </p>
                  )}
                  {!convertedQuestion && categories.length > 0 && (
                    <form action={convertQuestionSubmission} className="editor-form-grid">
                      <input type="hidden" name="submission_id" value={item.id} />
                      <TextField
                        name="title"
                        label="Draft question title"
                        value={item.question}
                        required
                        maxLength={240}
                      />
                      <TextField name="slug" label="Slug (optional)" />
                      <EditorSelect name="category_id" label="Category" options={categoryOptions} />
                      <TextArea
                        name="introduction"
                        label="Draft introduction"
                        value={item.context || item.question}
                        required
                        maxLength={4000}
                      />
                      <p className="editor-muted">
                        Conversion creates a private draft question linked to this submission.
                      </p>
                      <SaveButton>Create draft question</SaveButton>
                    </form>
                  )}
                  {!convertedQuestion && categories.length === 0 && (
                    <p className="editor-muted">
                      Add a category before converting this submission to a draft question.
                    </p>
                  )}
                  <form action={updateQuestionSubmission} className="editor-form-grid">
                    <input type="hidden" name="id" value={item.id} />
                    <EditorSelect
                      name="status"
                      label="Status"
                      value={item.status}
                      options={availableStatuses.map((status) => ({
                        value: status,
                        label: status,
                      }))}
                    />
                    <TextArea
                      name="editorial_notes"
                      label="Private editorial notes"
                      value={item.editorial_notes}
                      maxLength={4000}
                    />
                    <SaveButton>Save submission</SaveButton>
                  </form>
                </details>
              )
            })}
            {!questionSubmissions.length && (
              <p className="editor-muted">No question submissions yet.</p>
            )}
          </div>

          <div>
            <h3>Contact messages</h3>
            {contactSubmissions.map((item) => (
              <details className="editor-record" key={item.id}>
                <summary>
                  <span>{item.subject}</span>
                  <small>
                    {item.status} · {new Date(item.created_at).toLocaleDateString()}
                  </small>
                </summary>
                <p>{item.message}</p>
                <p>
                  {item.name} · {item.email}
                </p>
                <form action={updateContactSubmission} className="editor-form-grid">
                  <input type="hidden" name="id" value={item.id} />
                  <EditorSelect
                    name="status"
                    label="Status"
                    value={item.status}
                    options={contactStatuses.map((status) => ({ value: status, label: status }))}
                  />
                  <SaveButton>Save message</SaveButton>
                </form>
              </details>
            ))}
            {!contactSubmissions.length && <p className="editor-muted">No contact messages yet.</p>}
          </div>
        </div>
      </section>

      <section id="questions" className="editor-section">
        <div className="editor-section-heading">
          <p className="eyebrow">Editorial workflow</p>
          <h2>Questions</h2>
        </div>
        <details className="editor-record" open>
          <summary>
            <span>Add a question</span>
          </summary>
          <form action={saveQuestion} className="editor-form-grid">
            <TextField name="title" label="Title" required maxLength={240} />
            <TextField name="slug" label="Slug (optional; generated from title)" maxLength={200} />
            <EditorSelect name="category_id" label="Category" options={categoryOptions} />
            <EditorSelect
              name="status"
              label="Status"
              value="draft"
              options={questionStatuses.map((status) => ({ value: status, label: status }))}
            />
            <EditorSelect
              name="related_publication_id"
              label="Related publication (optional)"
              required={false}
              options={publicationOptions}
            />
            <TextArea name="introduction" label="Introduction" required maxLength={4000} />
            <Checkbox
              name="public_visibility"
              label="Visible in the public archive"
              checked={false}
            />
            <Checkbox name="featured" label="Feature on the home page" checked={false} />
            <SaveButton>Create question</SaveButton>
          </form>
        </details>
        {questions.map((item) => (
          <details className="editor-record" key={item.id}>
            <summary>
              <span>{item.title}</span>
              <small>
                {item.status} · {item.slug}
              </small>
            </summary>
            {item.origin_submission_id && (
              <p className="editor-muted">Created from a visitor submission.</p>
            )}
            <form action={saveQuestion} className="editor-form-grid">
              <input type="hidden" name="id" value={item.id} />
              <TextField name="title" label="Title" value={item.title} required maxLength={240} />
              <TextField name="slug" label="Slug" value={item.slug} required maxLength={200} />
              <EditorSelect
                name="category_id"
                label="Category"
                value={item.category_id}
                options={categoryOptions}
              />
              <EditorSelect
                name="status"
                label="Status"
                value={item.status}
                options={questionStatuses.map((status) => ({ value: status, label: status }))}
              />
              <EditorSelect
                name="related_publication_id"
                label="Related publication"
                value={item.related_publication_id}
                required={false}
                options={publicationOptions}
              />
              <TextArea
                name="introduction"
                label="Introduction"
                value={item.introduction}
                required
                maxLength={4000}
              />
              <Checkbox
                name="public_visibility"
                label="Visible in the public archive"
                checked={item.public_visibility}
              />
              <Checkbox name="featured" label="Feature on the home page" checked={item.featured} />
              <SaveButton />
            </form>
          </details>
        ))}
      </section>

      <section id="publications" className="editor-section">
        <div className="editor-section-heading">
          <p className="eyebrow">Reviewed content</p>
          <h2>Publications</h2>
          <p className="editor-muted">
            Covers and PDFs are stored in the private publication-files bucket.
          </p>
        </div>
        <details className="editor-record" open>
          <summary>
            <span>Add a publication</span>
          </summary>
          <PublicationForm>
            <TextField name="title" label="Title" required maxLength={240} />
            <TextField name="slug" label="Slug (optional; generated from title)" maxLength={200} />
            <TextField name="subtitle" label="Subtitle" maxLength={300} />
            <EditorSelect name="category_id" label="Category" options={categoryOptions} />
            <TextField name="issue_number" label="Issue number" required maxLength={80} />
            <TextField name="publication_date" label="Publication date" type="date" required />
            <TextField
              name="reading_time"
              label="Reading time (minutes)"
              type="number"
              value={5}
              required
            />
            <TextField name="author_or_contributor" label="Byline" maxLength={240} />
            <EditorSelect
              name="status"
              label="Status"
              value="draft"
              options={questionStatuses.map((status) => ({ value: status, label: status }))}
            />
            <FileField
              name="cover_file"
              label="Cover image (required; JPEG, PNG, or WebP)"
              accept="image/jpeg,image/png,image/webp"
              required
            />
            <FileField
              name="pdf_file"
              label="Publication PDF (required before publishing)"
              accept="application/pdf"
            />
            <TextArea name="description" label="Description" required maxLength={4000} />
            <PublicationFields content={[]} contributors={[]} />
            <Checkbox name="featured" label="Feature on the home page" checked={false} />
            <PublicationSubmitButton>Create publication</PublicationSubmitButton>
          </PublicationForm>
        </details>

        {publications.map((item) => {
          const itemRelations = relations.filter((relation) => relation.publication_id === item.id)
          const itemReferences = references.filter(
            (reference) => reference.publication_id === item.id,
          )
          return (
            <details className="editor-record" key={item.id}>
              <summary>
                <span>{item.title}</span>
                <small>
                  {item.status} · {item.issue_number}
                </small>
              </summary>
              <PublicationForm>
                <input type="hidden" name="id" value={item.id} />
                <TextField name="title" label="Title" value={item.title} required maxLength={240} />
                <TextField name="slug" label="Slug" value={item.slug} required maxLength={200} />
                <TextField name="subtitle" label="Subtitle" value={item.subtitle} maxLength={300} />
                <EditorSelect
                  name="category_id"
                  label="Category"
                  value={item.category_id}
                  options={categoryOptions}
                />
                <TextField
                  name="issue_number"
                  label="Issue number"
                  value={item.issue_number}
                  required
                  maxLength={80}
                />
                <TextField
                  name="publication_date"
                  label="Publication date"
                  type="date"
                  value={item.publication_date}
                  required
                />
                <TextField
                  name="reading_time"
                  label="Reading time (minutes)"
                  type="number"
                  value={item.reading_time}
                  required
                />
                <TextField
                  name="author_or_contributor"
                  label="Byline"
                  value={item.author_or_contributor}
                  maxLength={240}
                />
                <EditorSelect
                  name="status"
                  label="Status"
                  value={item.status}
                  options={questionStatuses.map((status) => ({ value: status, label: status }))}
                />
                <FileField
                  name="cover_file"
                  label="Replace cover (optional)"
                  accept="image/jpeg,image/png,image/webp"
                  currentPath={item.cover_path}
                />
                <FileField
                  name="pdf_file"
                  label="Replace PDF (optional)"
                  accept="application/pdf"
                  currentPath={item.pdf_path}
                />
                <TextArea
                  name="description"
                  label="Description"
                  value={item.description}
                  required
                  maxLength={4000}
                />
                <PublicationFields content={item.content} contributors={item.contributors} />
                <Checkbox
                  name="featured"
                  label="Feature on the home page"
                  checked={item.featured}
                />
                <PublicationSubmitButton>Save changes</PublicationSubmitButton>
              </PublicationForm>

              {deliveryCounts.has(item.id) && (
                <div className="editor-subsection">
                  <h3>Newsletter announcements</h3>
                  <p className="editor-muted">
                    {deliveryCounts.get(item.id)?.sent ?? 0} sent ·{' '}
                    {deliveryCounts.get(item.id)?.pending ?? 0} pending ·{' '}
                    {deliveryCounts.get(item.id)?.failed ?? 0} failed
                  </p>
                  {item.status === 'published' &&
                    ((deliveryCounts.get(item.id)?.pending ?? 0) > 0 ||
                      (deliveryCounts.get(item.id)?.failed ?? 0) > 0) && (
                      <form action={retryPublicationAnnouncement}>
                        <input type="hidden" name="publication_id" value={item.id} />
                        <SaveButton>Retry pending announcements</SaveButton>
                      </form>
                    )}
                </div>
              )}

              <div className="editor-subsection">
                <h3>Related publications</h3>
                {itemRelations.map((relation) => (
                  <form
                    action={removeRelatedPublication}
                    className="editor-inline-form"
                    key={relation.related_publication_id}
                  >
                    <input type="hidden" name="publication_id" value={item.id} />
                    <input
                      type="hidden"
                      name="related_publication_id"
                      value={relation.related_publication_id}
                    />
                    <span>
                      {relation.display_order + 1}.{' '}
                      {publicationById.get(relation.related_publication_id)?.title ??
                        'Unavailable publication'}
                    </span>
                    <button className="clear-filter" type="submit">
                      Remove relationship
                    </button>
                  </form>
                ))}
                <form action={addRelatedPublication} className="editor-form-grid">
                  <input type="hidden" name="publication_id" value={item.id} />
                  <EditorSelect
                    name="related_publication_id"
                    label="Add related publication"
                    options={[
                      { value: '', label: 'Choose a publication' },
                      ...publications
                        .filter((publication) => publication.id !== item.id)
                        .map((publication) => ({
                          value: publication.id,
                          label: publication.title,
                        })),
                    ]}
                  />
                  <TextField
                    name="display_order"
                    label="Display order"
                    type="number"
                    value={itemRelations.length}
                    required
                  />
                  <SaveButton>Add relationship</SaveButton>
                </form>

                <h3>Public references &amp; private notes</h3>
                {itemReferences.map((reference) => (
                  <article className="editor-record" key={reference.id}>
                    <p>
                      <strong>{reference.title}</strong> · {reference.source_type}
                      {reference.author_or_institution && ` · ${reference.author_or_institution}`}
                    </p>
                    {reference.url && (
                      <p className="editor-muted">
                        <a href={reference.url} target="_blank" rel="noreferrer">
                          {reference.url}
                        </a>
                      </p>
                    )}
                    {notesByReferenceId.get(reference.id) && (
                      <p className="editor-muted">
                        Private note: {notesByReferenceId.get(reference.id)}
                      </p>
                    )}
                  </article>
                ))}
                <form action={addReference} className="editor-form-grid">
                  <input type="hidden" name="publication_id" value={item.id} />
                  <TextField name="title" label="Reference title" required maxLength={300} />
                  <EditorSelect
                    name="source_type"
                    label="Source type"
                    options={referenceTypes.map((type) => ({ value: type, label: type }))}
                  />
                  <TextField
                    name="author_or_institution"
                    label="Author or institution"
                    maxLength={300}
                  />
                  <TextField
                    name="book_or_publication_title"
                    label="Book or journal title"
                    maxLength={300}
                  />
                  <TextField name="chapter" label="Chapter" maxLength={120} />
                  <TextField name="page" label="Page" maxLength={80} />
                  <TextField name="volume" label="Volume" maxLength={80} />
                  <TextField name="url" label="URL (HTTPS only)" type="url" maxLength={2000} />
                  <TextArea
                    name="editorial_notes"
                    label="Private editorial notes"
                    maxLength={2000}
                  />
                  <SaveButton>Add reference</SaveButton>
                </form>
              </div>
            </details>
          )
        })}
        {!publications.length && (
          <p className="editor-muted">No publications yet. Create a draft above.</p>
        )}
      </section>

      <section id="categories" className="editor-section">
        <div className="editor-section-heading">
          <p className="eyebrow">Archive structure</p>
          <h2>Categories</h2>
        </div>
        <details className="editor-record" open>
          <summary>
            <span>Add a category</span>
          </summary>
          <form action={saveCategory} className="editor-form-grid">
            <TextField name="name" label="Name" required maxLength={120} />
            <TextField name="slug" label="Slug (optional; generated from name)" maxLength={160} />
            <TextField
              name="display_order"
              label="Display order"
              type="number"
              value={categories.length}
              required
            />
            <TextArea name="description" label="Description" required maxLength={1000} />
            <Checkbox name="active" label="Active" checked />
            <SaveButton>Create category</SaveButton>
          </form>
        </details>
        {categories.map((item) => (
          <details className="editor-record" key={item.id}>
            <summary>
              <span>{item.name}</span>
              <small>
                {item.active ? 'Active' : 'Inactive'} · {item.slug}
              </small>
            </summary>
            <form action={saveCategory} className="editor-form-grid">
              <input type="hidden" name="id" value={item.id} />
              <TextField name="name" label="Name" value={item.name} required maxLength={120} />
              <TextField name="slug" label="Slug" value={item.slug} required maxLength={160} />
              <TextField
                name="display_order"
                label="Display order"
                type="number"
                value={item.display_order}
                required
              />
              <TextArea
                name="description"
                label="Description"
                value={item.description}
                required
                maxLength={1000}
              />
              <Checkbox name="active" label="Active" checked={item.active} />
              <SaveButton />
            </form>
          </details>
        ))}
      </section>

      <section id="newsletter" className="editor-section">
        <div className="editor-section-heading">
          <p className="eyebrow">Audience</p>
          <h2>
            Newsletter <span>{newsletterSubscribers.length}</span>
          </h2>
          <p className="editor-muted">
            Subscriber addresses are private. Unconfirmed addresses are not sent publication
            announcements.
          </p>
        </div>
        <div className="editor-media-grid">
          {newsletterSubscribers.map((subscriber) => (
            <article key={subscriber.email}>
              <strong>{subscriber.email}</strong>
              <span>
                {subscriber.unsubscribed_at
                  ? 'Unsubscribed'
                  : subscriber.confirmed_at
                    ? 'Subscribed'
                    : 'Pending confirmation'}
              </span>
              <small>{new Date(subscriber.subscribed_at).toLocaleDateString()}</small>
            </article>
          ))}
          {!newsletterSubscribers.length && (
            <p className="editor-muted">No newsletter subscribers yet.</p>
          )}
        </div>
      </section>
    </main>
  )
}
