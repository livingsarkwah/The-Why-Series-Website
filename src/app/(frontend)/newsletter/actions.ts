'use server'

import { redirect } from 'next/navigation'
import { createPublicSupabaseClient } from '@/lib/supabase/server'

function tokenFromForm(formData: FormData) {
  const token = formData.get('token')
  return typeof token === 'string' ? token : ''
}

export async function confirmNewsletter(formData: FormData) {
  const token = tokenFromForm(formData)
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(token)) {
    redirect('/newsletter/confirm?result=invalid')
  }

  const { data, error } = await createPublicSupabaseClient().rpc(
    'confirm_newsletter_subscription',
    { p_token: token },
  )
  if (error) {
    console.error('Newsletter confirmation failed:', error.message)
    redirect('/newsletter/confirm?result=error')
  }
  redirect(data ? '/newsletter/confirm?result=confirmed' : '/newsletter/confirm?result=invalid')
}

export async function unsubscribeNewsletter(formData: FormData) {
  const token = tokenFromForm(formData)
  if (!token || token.length > 255) redirect('/newsletter/unsubscribe?result=invalid')

  const { data, error } = await createPublicSupabaseClient().rpc('unsubscribe_newsletter', {
    p_token: token,
  })
  if (error) {
    console.error('Newsletter unsubscribe failed:', error.message)
    redirect('/newsletter/unsubscribe?result=error')
  }
  redirect(
    data ? '/newsletter/unsubscribe?result=unsubscribed' : '/newsletter/unsubscribe?result=invalid',
  )
}
