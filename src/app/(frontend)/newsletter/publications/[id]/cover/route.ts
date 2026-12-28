import { launchOverride, publicationsDueBy } from '@/lib/launch' // LAUNCH MODE
import { createPublicSupabaseClient } from '@/lib/supabase/server'

const publicationIdPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
const imageContentTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!publicationIdPattern.test(id)) {
    return new Response('This publication cover is not available.', { status: 404 })
  }

  const launch = launchOverride(new URL(request.url).searchParams.get('launch')) // LAUNCH MODE
  const supabase = createPublicSupabaseClient()
  const { data: publication, error } = await supabase
    .from('publications')
    .select('cover_path')
    .eq('id', id)
    .eq('status', 'published')
    .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
    .maybeSingle()

  if (error) {
    console.error('Could not load a published cover:', error.message)
    return new Response('Unable to load this publication cover.', { status: 500 })
  }
  if (!publication?.cover_path) {
    return new Response('This publication cover is not available.', { status: 404 })
  }

  const { data: signedFile, error: signingError } = await supabase.storage
    .from('publication-files')
    .createSignedUrl(publication.cover_path, 60)

  if (signingError) {
    console.error('Could not create a signed publication cover URL:', signingError.message)
    return new Response('This publication cover is temporarily unavailable.', { status: 502 })
  }

  let image: Response
  try {
    image = await fetch(signedFile.signedUrl, { cache: 'no-store' })
  } catch (error) {
    console.error('Could not retrieve a published cover:', error)
    return new Response('This publication cover is temporarily unavailable.', { status: 502 })
  }

  if (!image.ok) {
    console.error('Retrieving a published cover failed:', image.status)
    return new Response('This publication cover is temporarily unavailable.', { status: 502 })
  }

  const contentType = image.headers.get('content-type')?.split(';')[0]?.toLowerCase()
  if (!contentType || !imageContentTypes.has(contentType) || !image.body) {
    console.error('A published cover has an unsupported image content type:', contentType)
    return new Response('This publication cover is not available.', { status: 502 })
  }

  return new Response(image.body, {
    headers: {
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'Content-Disposition': 'inline',
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
