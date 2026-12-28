import { NextResponse } from 'next/server'
import { launchOverride, publicationsDueBy } from '@/lib/launch' // LAUNCH MODE
import { createPublicSupabaseClient } from '@/lib/supabase/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const launch = launchOverride(new URL(request.url).searchParams.get('launch')) // LAUNCH MODE
  const supabase = createPublicSupabaseClient()
  const { data: publication, error } = await supabase
    .from('publications')
    .select('pdf_path')
    .eq('slug', slug)
    .eq('status', 'published')
    .lte('publication_date', publicationsDueBy(launch)) // LAUNCH MODE
    .maybeSingle()

  if (error) {
    console.error('Could not load a published PDF:', error.message)
    return new Response('Unable to load this publication file.', { status: 500 })
  }
  if (!publication?.pdf_path) {
    return new Response('This publication file is not available.', { status: 404 })
  }

  const { data, error: signingError } = await supabase.storage
    .from('publication-files')
    .createSignedUrl(publication.pdf_path, 60 * 60, { download: true })

  if (signingError) {
    console.error('Could not create a signed PDF URL:', signingError.message)
    return new Response('This publication file is temporarily unavailable.', { status: 502 })
  }

  const response = NextResponse.redirect(data.signedUrl)
  response.headers.set('Cache-Control', 'private, no-store, max-age=0')
  return response
}
