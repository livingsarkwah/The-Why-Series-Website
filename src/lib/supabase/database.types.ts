type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type CategoryRow = {
  id: string
  name: string
  slug: string
  description: string
  display_order: number
  active: boolean
  image_media_id: string | null
  created_at: string
  updated_at: string
}

export type MediaRow = {
  id: string
  storage_path: string
  file_name: string
  content_type: string
  alt: string
  folder_id: string | null
  created_at: string
}

export type MediaFolderRow = {
  id: string
  name: string
  parent_id: string | null
  created_at: string
}

export type MediaTagRow = {
  id: string
  name: string
  created_at: string
}

export type MediaTagAssignmentRow = {
  media_id: string
  tag_id: string
}

export type PublicationRow = {
  id: string
  title: string
  slug: string
  subtitle: string | null
  description: string
  category_id: string
  issue_number: string
  publication_date: string
  reading_time: number
  featured: boolean
  status: 'draft' | 'published' | 'archived'
  cover_media_id: string | null
  pdf_media_id: string | null
  created_at: string
  updated_at: string
}

export type PublicationContributorRow = {
  id: string
  publication_id: string
  name: string
  role: string
  display_order: number
}

export type PublicationPageRow = {
  id: string
  publication_id: string
  media_id: string
  alt: string
  caption: string | null
  contents_label: string | null
  display_order: number
}

export type QuestionRow = {
  id: string
  title: string
  slug: string
  introduction: string
  category_id: string
  public_visibility: boolean
  featured: boolean
  status: 'draft' | 'published' | 'archived'
  related_publication_id: string | null
  created_at: string
  updated_at: string
}

export type QuestionSubmissionRow = {
  id: string
  question: string
  context: string | null
  name: string | null
  email: string | null
  status: 'pending' | 'under-review' | 'accepted' | 'rejected' | 'converted' | 'archived'
  editorial_notes: string | null
  converted_question_id: string | null
  created_at: string
}

export type ContactSubmissionRow = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: 'new' | 'read' | 'replied' | 'archived'
  created_at: string
}

export type ReferenceRow = {
  id: string
  title: string
  author_or_institution: string | null
  source_type: 'book' | 'journal' | 'website' | 'manuscript' | 'other'
  book_or_publication_title: string | null
  chapter: string | null
  page: string | null
  volume: string | null
  url: string | null
  publication_id: string
  created_at: string
}

export type ReferenceEditorialNoteRow = {
  reference_id: string
  editorial_notes: string
}

type PublicSchema = {
  Tables: {
    admin_users: Table<{ user_id: string; created_at: string }>
    categories: Table<CategoryRow>
    media_folders: Table<MediaFolderRow>
    media_tags: Table<MediaTagRow>
    media: Table<MediaRow>
    media_tag_assignments: Table<MediaTagAssignmentRow>
    publications: Table<PublicationRow>
    publication_contributors: Table<PublicationContributorRow>
    publication_pages: Table<PublicationPageRow>
    questions: Table<QuestionRow>
    question_editorial_metadata: Table<{ question_id: string; origin_submission_id: string | null }>
    question_submissions: Table<QuestionSubmissionRow>
    contact_submissions: Table<ContactSubmissionRow>
    publication_references: Table<ReferenceRow>
    reference_editorial_notes: Table<ReferenceEditorialNoteRow>
  }
  Views: Record<string, never>
  Functions: {
    is_editor: { Args: Record<PropertyKey, never>; Returns: boolean }
  }
  Enums: Record<string, never>
  CompositeTypes: Record<string, never>
}

export type Database = { public: PublicSchema }

export type Media = MediaRow & { url: string }

export type PublicationPage = PublicationPageRow & { image: Media | null }

export type Category = CategoryRow & { image: Media | null }

export type Question = QuestionRow & {
  category: Category | null
  relatedPublication: Pick<PublicationRow, 'title' | 'slug' | 'description'> | null
}

export type Publication = PublicationRow & {
  category: Category | null
  cover: Media | null
  pdf: Media | null
  pages: PublicationPage[]
  contributors: PublicationContributorRow[]
  references: ReferenceRow[]
}

export type PageResult<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}
