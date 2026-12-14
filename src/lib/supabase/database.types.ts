export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Table<Row> = {
  Row: Row
  Insert: Partial<Row>
  Update: Partial<Row>
  Relationships: []
}

export type CategoryRow = {
  id: string
  name: string
  slug: string
  description: string
  display_order: number
  active: boolean
  created_at: string
  updated_at: string
}

export type QuestionRow = {
  id: string
  title: string
  slug: string
  introduction: string
  category_id: string
  featured: boolean
  public_visibility: boolean
  status: 'draft' | 'published' | 'archived'
  related_publication_id: string | null
  origin_submission_id: string | null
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
  created_at: string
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
  author_or_contributor: string | null
  contributors: Json
  featured: boolean
  status: 'draft' | 'published' | 'archived'
  cover_path: string
  pdf_path: string | null
  content: Json
  created_at: string
  updated_at: string
}

export type PublicationRelatedRow = {
  publication_id: string
  related_publication_id: string
  display_order: number
  created_at: string
}

export type ReferenceRow = {
  id: string
  publication_id: string
  title: string
  author_or_institution: string | null
  source_type: 'book' | 'journal' | 'website' | 'manuscript' | 'other'
  book_or_publication_title: string | null
  chapter: string | null
  page: string | null
  volume: string | null
  url: string | null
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

export type NewsletterSubscriberRow = {
  email: string
  subscribed_at: string
  unsubscribe_token: string
  unsubscribed_at: string | null
  confirmation_token: string
  confirmed_at: string | null
}

export type NewsletterPublicationDeliveryRow = {
  id: string
  publication_id: string
  subscriber_email: string
  status: 'pending' | 'sent' | 'failed' | 'skipped'
  attempt_count: number
  resend_email_id: string | null
  last_error: string | null
  created_at: string
  sent_at: string | null
}

type PublicSchema = {
  Tables: {
    categories: Table<CategoryRow>
    questions: Table<QuestionRow>
    question_submissions: Table<QuestionSubmissionRow>
    publications: Table<PublicationRow>
    publication_related_publications: Table<PublicationRelatedRow>
    publication_references: Table<ReferenceRow>
    reference_editorial_notes: Table<{
      reference_id: string
      editorial_notes: string
      updated_at: string
    }>
    contact_submissions: Table<ContactSubmissionRow>
    newsletter_subscribers: Table<NewsletterSubscriberRow>
    newsletter_publication_deliveries: Table<NewsletterPublicationDeliveryRow>
  }
  Views: Record<string, never>
  Functions: {
    is_editor: { Args: Record<string, never>; Returns: boolean }
    unsubscribe_newsletter: { Args: { p_token: string }; Returns: boolean }
    request_newsletter_confirmation: {
      Args: { p_email: string }
      Returns: { status: string; token: string | null }[]
    }
    confirm_newsletter_subscription: { Args: { p_token: string }; Returns: boolean }
  }
  Enums: Record<string, never>
  CompositeTypes: Record<string, never>
}

export type Database = { public: PublicSchema }

export type Category = CategoryRow

export type PublicationSummary = Pick<
  PublicationRow,
  | 'id'
  | 'title'
  | 'slug'
  | 'description'
  | 'issue_number'
  | 'publication_date'
  | 'reading_time'
  | 'cover_path'
> & { coverUrl: string | null }

export type PublicationContributor = {
  name: string
  role?: string | null
}

export type Publication = PublicationRow & {
  category: Category | null
  coverUrl: string | null
  pdfUrl: string | null
  publicationContributors: PublicationContributor[]
  references: ReferenceRow[]
  relatedPublications: PublicationSummary[]
}

export type Question = QuestionRow & {
  category: Category | null
  relatedPublication: Pick<PublicationRow, 'title' | 'slug' | 'description'> | null
}

export type PageResult<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}
