import type { Json } from '@/lib/supabase/database.types'
import { PublicationContent } from './PublicationContent'
import { ReadingProgress } from './ReadingProgress'

export function PublicationReader({ content }: { content: Json }) {
  return (
    <article className="publication-reader" aria-label="Publication reading content">
      <ReadingProgress />
      <div className="publication-reader-body" id="publication-reader-content">
        <PublicationContent content={content} />
      </div>
    </article>
  )
}
