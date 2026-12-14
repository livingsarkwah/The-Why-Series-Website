import {
  renderNewsletterConfirmationEmail,
  renderPublicationAnnouncementEmail,
} from '@/lib/email-templates'
import { createPublicSupabaseClient } from '@/lib/supabase/server'

function htmlResponse(html: string) {
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== 'development') {
    return new Response('Not found.', { status: 404 })
  }

  const origin = new URL(request.url).origin
  const params = new URL(request.url).searchParams
  const type = params.get('type') ?? 'confirmation'

  if (type === 'confirmation') {
    const confirmationUrl = new URL('/newsletter/confirm?token=preview-only', origin).toString()
    return htmlResponse(
      renderNewsletterConfirmationEmail({
        confirmationUrl,
        websiteUrl: new URL('/', origin).toString(),
        contactUrl: new URL('/contact', origin).toString(),
      }),
    )
  }

  if (type !== 'announcement') {
    return new Response('Choose type=confirmation or type=announcement.', { status: 400 })
  }

  const { data: publication, error } = await createPublicSupabaseClient()
    .from('publications')
    .select('id,title,description,issue_number,slug,cover_path')
    .eq('status', 'published')
    .order('publication_date', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('Could not load a publication for email preview:', error.message)
    return new Response('Unable to load a publication for preview.', { status: 500 })
  }
  if (!publication) {
    return new Response('Publish a publication to preview its announcement email.', {
      status: 404,
    })
  }

  const publicationUrl = new URL(
    `/publications/${encodeURIComponent(publication.slug)}`,
    origin,
  ).toString()
  const coverUrl = publication.cover_path
    ? new URL(
        `/newsletter/publications/${encodeURIComponent(publication.id)}/cover`,
        origin,
      ).toString()
    : null
  return htmlResponse(
    renderPublicationAnnouncementEmail({
      publication: {
        title: publication.title,
        description: publication.description,
        edition: publication.issue_number,
        coverUrl,
      },
      publicationUrl,
      websiteUrl: new URL('/', origin).toString(),
      contactUrl: new URL('/contact', origin).toString(),
      unsubscribeUrl: new URL('/newsletter/unsubscribe?token=preview-only', origin).toString(),
    }),
  )
}
