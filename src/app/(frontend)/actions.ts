'use server'

import { createPublicSupabaseClient } from '@/lib/supabase/server'
import { sendNewsletterConfirmation } from '@/lib/email'

export type FormState = {
  status: 'idle' | 'success' | 'error'
  message: string
  errors?: Record<string, string>
}

const initialError = (message: string, errors?: Record<string, string>): FormState => ({
  status: 'error',
  message,
  errors,
})

function value(formData: FormData, key: string) {
  const raw = formData.get(key)
  return typeof raw === 'string' ? raw.trim() : ''
}

function validEmail(email: string) {
  return !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function submitQuestion(_: FormState, formData: FormData): Promise<FormState> {
  const question = value(formData, 'question')
  const context = value(formData, 'context')
  const name = value(formData, 'name')
  const email = value(formData, 'email')
  const website = value(formData, 'website')
  if (website) return { status: 'success', message: 'Thank you. Your question has been received.' }

  const errors: Record<string, string> = {}
  if (question.length < 10) errors.question = 'Please enter a complete question.'
  if (question.length > 1200) errors.question = 'Keep your question under 1,200 characters.'
  if (context.length > 2000) errors.context = 'Keep your context under 2,000 characters.'
  if (name.length > 120) errors.name = 'Keep your name under 120 characters.'
  if (email.length > 200) errors.email = 'Keep your email under 200 characters.'
  if (!validEmail(email)) errors.email = 'Enter a valid email address.'
  if (Object.keys(errors).length)
    return initialError('Please check the highlighted fields.', errors)

  const supabase = createPublicSupabaseClient()
  const { error } = await supabase.from('question_submissions').insert({
    question,
    context: context || null,
    name: name || null,
    email: email || null,
  })
  if (error) {
    console.error('Question submission failed:', error.message)
    return initialError('We could not submit your question. Please try again.')
  }
  return {
    status: 'success',
    message: 'Thank you. Your question is now with our editorial team for private review.',
  }
}

export async function submitContact(_: FormState, formData: FormData): Promise<FormState> {
  const name = value(formData, 'name')
  const email = value(formData, 'email')
  const subject = value(formData, 'subject')
  const message = value(formData, 'message')
  const website = value(formData, 'website')
  if (website) return { status: 'success', message: 'Your message has been received.' }

  const errors: Record<string, string> = {}
  if (name.length < 2) errors.name = 'Please enter your name.'
  if (name.length > 120) errors.name = 'Keep your name under 120 characters.'
  if (!validEmail(email) || !email) errors.email = 'Enter a valid email address.'
  if (email.length > 200) errors.email = 'Keep your email under 200 characters.'
  if (subject.length < 3) errors.subject = 'Please enter a subject.'
  if (subject.length > 180) errors.subject = 'Keep your subject under 180 characters.'
  if (message.length < 10) errors.message = 'Please enter a little more detail.'
  if (message.length > 4000) errors.message = 'Keep your message under 4,000 characters.'
  if (Object.keys(errors).length)
    return initialError('Please check the highlighted fields.', errors)

  const supabase = createPublicSupabaseClient()
  const { error } = await supabase.from('contact_submissions').insert({
    name,
    email,
    subject,
    message,
  })
  if (error) {
    console.error('Contact submission failed:', error.message)
    return initialError('We could not send your message. Please try again.')
  }
  return {
    status: 'success',
    message: 'Thank you. Your message has been sent to the editorial team.',
  }
}

export async function subscribeNewsletter(_: FormState, formData: FormData): Promise<FormState> {
  const email = value(formData, 'newsletter-email').toLowerCase()
  const website = value(formData, 'newsletter-website')
  if (website) return { status: 'success', message: 'Thanks for signing up.' }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return initialError('Enter a valid email address.')
  }

  const supabase = createPublicSupabaseClient()
  const { data, error } = await supabase.rpc('request_newsletter_confirmation', {
    p_email: email,
  })
  if (error) {
    console.error('Newsletter subscription failed:', error.message)
    return initialError('We could not save your subscription. Please try again.')
  }

  const result = data[0]
  if (!result || result.status === 'invalid' || result.status === 'unavailable') {
    console.error('Newsletter subscription could not be created:', result?.status ?? 'no result')
    return {
      status: 'success',
      message: 'If this address can be subscribed, a confirmation email will be sent.',
    }
  }
  if (result.status === 'already-subscribed') {
    return {
      status: 'success',
      message: 'If this address can be subscribed, a confirmation email will be sent.',
    }
  }
  if (!result.token) {
    console.error('Newsletter confirmation token was not returned.')
    return initialError('We could not send a confirmation email. Please try again.')
  }

  const emailResult = await sendNewsletterConfirmation(email, result.token)
  if (emailResult.error) {
    console.error('Newsletter confirmation email failed:', emailResult.error)
    return initialError(
      'Your request was saved, but we could not send the confirmation email. Submit again to retry.',
    )
  }

  return {
    status: 'success',
    message: 'Check your inbox for a link to confirm your newsletter subscription.',
  }
}
