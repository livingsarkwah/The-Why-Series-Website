import Link from 'next/link'
import { redirect } from 'next/navigation'
import { signOutEditor, saveCategory, saveQuestion, savePublication, uploadMedia, addPublicationPage, deletePublicationPage, addContributor, addReference, updateQuestionSubmission, updateContactSubmission } from './actions'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const questionStatuses = ['draft', 'published', 'archived'] as const
const questionSubmissionStatuses = ['pending', 'under-review', 'accepted', 'rejected', 'converted', 'archived'] as const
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
        {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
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
}: {
  name: string
  label: string
  value?: string | number | null
  required?: boolean
  type?: string
}) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      <input name={name} type={type} defaultValue={value ?? ''} required={required} />
    </label>
  )
}

function TextArea({
  name,
  label,
  value,
  required = false,
}: {
  name: string
  label: string
  value?: string | null
  required?: boolean
}) {
  return (
    <label className="editor-field">
      <span>{label}</span>
      <textarea name={name} defaultValue={value ?? ''} required={required} rows={3} />
    </label>
  )
}

function Checkbox({
  name,
  label,
  checked,
}: {
  name: string
  label: string
  checked: boolean
}) {
  return (
    <label className="editor-check">
      <input type="checkbox" name={name} defaultChecked={checked} />
      {label}
    </label>
  )
}

function SaveButton({ children = 'Save changes' }: { children?: string }) {
  return <button type="submit" className="button lime">{children}</button>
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
    publicationResult,
    mediaResult,
    questionSubmissionResult,
    contactSubmissionResult,
    pageResult,
    contributorResult,
    referenceResult,
    referenceNoteResult,
  ] = await Promise.all([
    supabase.from('categories').select('*').order('display_order').limit(100),
    supabase.from('questions').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('publications').select('*').order('publication_date', { ascending: false }).limit(50),
    supabase.from('media').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('question_submissions').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('contact_submissions').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('publication_pages').select('*').order('display_order').limit(500),
    supabase.from('publication_contributors').select('*').order('display_order').limit(250),
    supabase.from('publication_references').select('*').order('created_at', { ascending: false }).limit(250),
    supabase.from('reference_editorial_notes').select('*').limit(250),
  ])
  const categories = assertQuery(categoryResult)
  const questions = assertQuery(questionResult)
  const publications = assertQuery(publicationResult)
  const media = assertQuery(mediaResult)
  const questionSubmissions = assertQuery(questionSubmissionResult)
  const contactSubmissions = assertQuery(contactSubmissionResult)
  const pages = assertQuery(pageResult)
  const contributors = assertQuery(contributorResult)
  const references = assertQuery(referenceResult)
  const referenceNotes = assertQuery(referenceNoteResult)
  const params = await searchParams

  return (
    <main className="editor-shell">
      <header className="editor-topbar">
        <Link href="/" className="brand" aria-label="The Why Series home">
          <span className="brand-mark">WHY</span>
          <span className="brand-copy">THE<br />SERIES</span>
        </Link>
        <nav aria-label="Editorial sections">
          <a href="#inbox">Inbox</a>
          <a href="#questions">Questions</a>
          <a href="#publications">Publications</a>
          <a href="#media">Media</a>
          <a href="#categories">Categories</a>
        </nav>
        <form action={signOutEditor}><button className="clear-filter" type="submit">Sign out</button></form>
      </header>

      <section className="editor-heading">
        <p className="eyebrow">Private editorial workspace</p>
        <h1>Editorial<br /><em>studio.</em></h1>
        <p>Manage the published archive and review incoming submissions.</p>
      </section>

      {params.error && <p className="form-status error" role="alert">That change could not be saved. Check the fields and try again.</p>}
      {params.notice && <p className="form-status success" role="status">Saved successfully.</p>}

      <section id="inbox" className="editor-section">
        <div className="editor-section-heading"><p className="eyebrow">Private submissions</p><h2>Inbox <span>{questionSubmissions.length + contactSubmissions.length}</span></h2></div>
        <div className="editor-columns">
          <div>
            <h3>Questions</h3>
            {questionSubmissions.map((item) => (
              <details className="editor-record" key={item.id}>
                <summary><span>{item.question}</span><small>{item.status} · {new Date(item.created_at).toLocaleDateString()}</small></summary>
                <p>{item.context}</p><p>{item.name}{item.email ? ` · ${item.email}` : ''}</p>
                <form action={updateQuestionSubmission} className="editor-form-grid">
                  <input type="hidden" name="id" value={item.id} />
                  <EditorSelect name="status" label="Status" value={item.status} options={questionSubmissionStatuses.map((status) => ({ value: status, label: status }))} />
                  <EditorSelect name="converted_question_id" label="Converted question" value={item.converted_question_id} required={false} options={[{ value: '', label: 'None' }, ...questions.map((question) => ({ value: question.id, label: question.title }))]} />
                  <TextArea name="editorial_notes" label="Private editorial notes" value={item.editorial_notes} />
                  <SaveButton />
                </form>
              </details>
            ))}
            {!questionSubmissions.length && <p className="editor-muted">No question submissions yet.</p>}
          </div>
          <div>
            <h3>Contact messages</h3>
            {contactSubmissions.map((item) => (
              <details className="editor-record" key={item.id}>
                <summary><span>{item.subject}</span><small>{item.status} · {new Date(item.created_at).toLocaleDateString()}</small></summary>
                <p>{item.message}</p><p>{item.name} · {item.email}</p>
                <form action={updateContactSubmission} className="editor-form-grid">
                  <input type="hidden" name="id" value={item.id} />
                  <EditorSelect name="status" label="Status" value={item.status} options={contactStatuses.map((status) => ({ value: status, label: status }))} />
                  <SaveButton />
                </form>
              </details>
            ))}
            {!contactSubmissions.length && <p className="editor-muted">No contact messages yet.</p>}
          </div>
        </div>
      </section>

      <section id="questions" className="editor-section">
        <div className="editor-section-heading"><p className="eyebrow">Editorial workflow</p><h2>Questions</h2></div>
        <details className="editor-record" open>
          <summary><span>Add a question</span></summary>
          <form action={saveQuestion} className="editor-form-grid">
            <TextField name="title" label="Title" required />
            <TextField name="slug" label="Slug (optional; generated from title)" />
            <EditorSelect name="category_id" label="Category" options={categories.map((item) => ({ value: item.id, label: item.name }))} />
            <EditorSelect name="status" label="Status" value="draft" options={questionStatuses.map((status) => ({ value: status, label: status }))} />
            <EditorSelect name="related_publication_id" label="Related publication (optional)" required={false} options={[{ value: '', label: 'None' }, ...publications.map((item) => ({ value: item.id, label: item.title }))]} />
            <TextArea name="introduction" label="Introduction" required />
            <Checkbox name="public_visibility" label="Visible in the public archive" checked={false} />
            <Checkbox name="featured" label="Feature on the home page" checked={false} />
            <SaveButton>Publish question</SaveButton>
          </form>
        </details>
        {questions.map((item) => (
          <details className="editor-record" key={item.id}>
            <summary><span>{item.title}</span><small>{item.status} · {item.slug}</small></summary>
            <form action={saveQuestion} className="editor-form-grid">
              <input type="hidden" name="id" value={item.id} />
              <TextField name="title" label="Title" value={item.title} required />
              <TextField name="slug" label="Slug" value={item.slug} required />
              <EditorSelect name="category_id" label="Category" value={item.category_id} options={categories.map((category) => ({ value: category.id, label: category.name }))} />
              <EditorSelect name="status" label="Status" value={item.status} options={questionStatuses.map((status) => ({ value: status, label: status }))} />
              <EditorSelect name="related_publication_id" label="Related publication" value={item.related_publication_id} required={false} options={[{ value: '', label: 'None' }, ...publications.map((publication) => ({ value: publication.id, label: publication.title }))]} />
              <TextArea name="introduction" label="Introduction" value={item.introduction} required />
              <Checkbox name="public_visibility" label="Visible in the public archive" checked={item.public_visibility} />
              <Checkbox name="featured" label="Feature on the home page" checked={item.featured} />
              <SaveButton />
            </form>
          </details>
        ))}
      </section>

      <section id="publications" className="editor-section">
        <div className="editor-section-heading"><p className="eyebrow">Reviewed content</p><h2>Publications</h2></div>
        <details className="editor-record" open>
          <summary><span>Add a publication</span></summary>
          <form action={savePublication} className="editor-form-grid">
            <TextField name="title" label="Title" required />
            <TextField name="slug" label="Slug (optional; generated from title)" />
            <TextField name="subtitle" label="Subtitle" />
            <EditorSelect name="category_id" label="Category" options={categories.map((item) => ({ value: item.id, label: item.name }))} />
            <TextField name="issue_number" label="Issue number" required />
            <TextField name="publication_date" label="Publication date" type="date" required />
            <TextField name="reading_time" label="Reading time (minutes)" type="number" value={5} required />
            <EditorSelect name="status" label="Status" value="draft" options={questionStatuses.map((status) => ({ value: status, label: status }))} />
            <EditorSelect name="cover_media_id" label="Cover image" required={false} options={[{ value: '', label: 'Choose later' }, ...media.filter((item) => item.content_type.startsWith('image/')).map((item) => ({ value: item.id, label: item.file_name }))]} />
            <EditorSelect name="pdf_media_id" label="PDF file" required={false} options={[{ value: '', label: 'None' }, ...media.filter((item) => item.content_type === 'application/pdf').map((item) => ({ value: item.id, label: item.file_name }))]} />
            <TextArea name="description" label="Description" required />
            <Checkbox name="featured" label="Feature on the home page" checked={false} />
            <SaveButton>Create publication</SaveButton>
          </form>
        </details>
        {publications.map((item) => (
          <details className="editor-record" key={item.id}>
            <summary><span>{item.title}</span><small>{item.status} · {item.issue_number}</small></summary>
            <form action={savePublication} className="editor-form-grid">
              <input type="hidden" name="id" value={item.id} />
              <TextField name="title" label="Title" value={item.title} required />
              <TextField name="slug" label="Slug" value={item.slug} required />
              <TextField name="subtitle" label="Subtitle" value={item.subtitle} />
              <EditorSelect name="category_id" label="Category" value={item.category_id} options={categories.map((category) => ({ value: category.id, label: category.name }))} />
              <TextField name="issue_number" label="Issue number" value={item.issue_number} required />
              <TextField name="publication_date" label="Publication date" type="date" value={item.publication_date} required />
              <TextField name="reading_time" label="Reading time (minutes)" type="number" value={item.reading_time} required />
              <EditorSelect name="status" label="Status" value={item.status} options={questionStatuses.map((status) => ({ value: status, label: status }))} />
              <EditorSelect name="cover_media_id" label="Cover image" value={item.cover_media_id} required={false} options={[{ value: '', label: 'None' }, ...media.filter((asset) => asset.content_type.startsWith('image/')).map((asset) => ({ value: asset.id, label: asset.file_name }))]} />
              <EditorSelect name="pdf_media_id" label="PDF file" value={item.pdf_media_id} required={false} options={[{ value: '', label: 'None' }, ...media.filter((asset) => asset.content_type === 'application/pdf').map((asset) => ({ value: asset.id, label: asset.file_name }))]} />
              <TextArea name="description" label="Description" value={item.description} required />
              <Checkbox name="featured" label="Feature on the home page" checked={item.featured} />
              <SaveButton />
            </form>
            <div className="editor-subsection">
              <h3>Reader pages</h3>
              {pages.filter((page) => page.publication_id === item.id).map((page) => (
                <form action={deletePublicationPage} className="editor-inline-form" key={page.id}>
                  <input type="hidden" name="id" value={page.id} />
                  <span>{page.display_order + 1}. {page.alt}</span>
                  <button className="clear-filter" type="submit">Remove page</button>
                </form>
              ))}
              <form action={addPublicationPage} className="editor-form-grid">
                <input type="hidden" name="publication_id" value={item.id} />
                <EditorSelect name="media_id" label="Page image" options={media.filter((asset) => asset.content_type.startsWith('image/')).map((asset) => ({ value: asset.id, label: asset.file_name }))} />
                <TextField name="alt" label="Accessible description" required />
                <TextField name="contents_label" label="Contents label" />
                <TextField name="display_order" label="Display position (starts at 0)" type="number" value={pages.filter((page) => page.publication_id === item.id).length} required />
                <TextArea name="caption" label="Caption" />
                <SaveButton>Add reader page</SaveButton>
              </form>
              <h3>Contributors</h3>
              {contributors.filter((contributor) => contributor.publication_id === item.id).map((contributor) => (
                <p className="editor-muted" key={contributor.id}>{contributor.name}{contributor.role ? ` · ${contributor.role}` : ''}</p>
              ))}
              <form action={addContributor} className="editor-form-grid">
                <input type="hidden" name="publication_id" value={item.id} />
                <TextField name="name" label="Contributor name" required />
                <TextField name="role" label="Role" />
                <TextField name="display_order" label="Display position" type="number" value={contributors.filter((contributor) => contributor.publication_id === item.id).length} required />
                <SaveButton>Add contributor</SaveButton>
              </form>
              <h3>References</h3>
              {references.filter((reference) => reference.publication_id === item.id).map((reference) => (
                <p className="editor-muted" key={reference.id}>
                  {reference.title} · {reference.source_type}
                  {referenceNotes.find((note) => note.reference_id === reference.id)?.editorial_notes
                    ? ` · Private note: ${referenceNotes.find((note) => note.reference_id === reference.id)?.editorial_notes}`
                    : ''}
                </p>
              ))}
              <form action={addReference} className="editor-form-grid">
                <input type="hidden" name="publication_id" value={item.id} />
                <TextField name="title" label="Reference title" required />
                <EditorSelect name="source_type" label="Source type" options={referenceTypes.map((type) => ({ value: type, label: type }))} />
                <TextField name="author_or_institution" label="Author or institution" />
                <TextField name="book_or_publication_title" label="Book or journal title" />
                <TextField name="chapter" label="Chapter" />
                <TextField name="page" label="Page" />
                <TextField name="volume" label="Volume" />
                <TextField name="url" label="URL (https://)" type="url" />
                <TextArea name="editorial_notes" label="Private editorial notes" />
                <SaveButton>Add reference</SaveButton>
              </form>
            </div>
          </details>
        ))}
      </section>

      <section id="media" className="editor-section">
        <div className="editor-section-heading"><p className="eyebrow">Supabase Storage</p><h2>Media library</h2></div>
        <form action={uploadMedia} className="editor-form-grid" encType="multipart/form-data">
          <TextField name="alt" label="Accessible description" />
          <label className="editor-field"><span>Image or PDF (max 25 MB)</span><input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></label>
          <SaveButton>Upload media</SaveButton>
        </form>
        <div className="editor-media-grid">
          {media.map((item) => (
            <article key={item.id}>
              <strong>{item.file_name}</strong>
              <span>{item.content_type}</span>
              {item.alt && <small>{item.alt}</small>}
            </article>
          ))}
        </div>
      </section>

      <section id="categories" className="editor-section">
        <div className="editor-section-heading"><p className="eyebrow">Archive structure</p><h2>Categories</h2></div>
        <details className="editor-record" open>
          <summary><span>Add a category</span></summary>
          <form action={saveCategory} className="editor-form-grid">
            <TextField name="name" label="Name" required />
            <TextField name="slug" label="Slug (optional; generated from name)" />
            <TextField name="display_order" label="Display order" type="number" value={categories.length} required />
            <EditorSelect name="image_media_id" label="Category image (optional)" required={false} options={[{ value: '', label: 'None' }, ...media.filter((item) => item.content_type.startsWith('image/')).map((item) => ({ value: item.id, label: item.file_name }))]} />
            <TextArea name="description" label="Description" required />
            <Checkbox name="active" label="Active" checked />
            <SaveButton>Create category</SaveButton>
          </form>
        </details>
        {categories.map((item) => (
          <details className="editor-record" key={item.id}>
            <summary><span>{item.name}</span><small>{item.slug}</small></summary>
            <form action={saveCategory} className="editor-form-grid">
              <input type="hidden" name="id" value={item.id} />
              <TextField name="name" label="Name" value={item.name} required />
              <TextField name="slug" label="Slug" value={item.slug} required />
              <TextField name="display_order" label="Display order" type="number" value={item.display_order} required />
              <EditorSelect name="image_media_id" label="Category image (optional)" value={item.image_media_id} required={false} options={[{ value: '', label: 'None' }, ...media.filter((asset) => asset.content_type.startsWith('image/')).map((asset) => ({ value: asset.id, label: asset.file_name }))]} />
              <TextArea name="description" label="Description" value={item.description} required />
              <Checkbox name="active" label="Active" checked={item.active} />
              <SaveButton />
            </form>
          </details>
        ))}
      </section>
    </main>
  )
}
