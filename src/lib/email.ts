import 'server-only'

import { Resend } from 'resend'
import {
  renderNewsletterConfirmationEmail,
  renderPublicationAnnouncementEmail,
} from '@/lib/email-templates'

type SendResult = { id: string | null; error: string | null }

type EmailConfiguration = { ok: false; error: string } | { ok: true; resend: Resend; from: string }

type PublicationEmail = {
  title: string
  description: string
  slug: string
  id: string
  issueNumber?: string | null
  coverPath?: string | null
}

function emailConfiguration(): EmailConfiguration {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL
  if (!apiKey || !from) {
    return {
      ok: false,
      error: 'Email is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.',
    }
  }
  return { ok: true, resend: new Resend(apiKey), from }
}

function siteUrl(path: string) {
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000')
  const url = new URL(path, origin)
  if (!['localhost', '127.0.0.1', '::1'].includes(url.hostname)) {
    url.protocol = 'https:'
  }
  return url.toString()
}

async function sendEmail(input: {
  to: string
  subject: string
  text: string
  html: string
  idempotencyKey: string
}): Promise<SendResult> {
  const configuration = emailConfiguration()
  if (!configuration.ok) return { id: null, error: configuration.error }

  try {
    const { data, error } = await configuration.resend.emails.send(
      {
        from: configuration.from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
      },
      { idempotencyKey: input.idempotencyKey },
    )
    if (error) return { id: null, error: error.message }
    if (!data?.id) return { id: null, error: 'Resend returned no email ID.' }
    return { id: data.id, error: null }
  } catch (error) {
    return {
      id: null,
      error: error instanceof Error ? error.message : 'The email provider request failed.',
    }
  }
}

export function sendNewsletterConfirmation(email: string, token: string) {
  const confirmationUrl = siteUrl(`/newsletter/confirm?token=${encodeURIComponent(token)}`)
  const websiteUrl = siteUrl('/')
  const contactUrl = siteUrl('/contact')
  return sendEmail({
    to: email,
    subject: 'Confirm your THE WHY SERIES newsletter subscription',
    idempotencyKey: `newsletter-confirmation/${token}`,
    text: [
      'THE WHY SERIES',
      'Understanding Islam, One Question at a Time.',
      '',
      'Thank you for your interest in thoughtful questions and careful learning.',
      '',
      'Confirm your subscription by opening this link:',
      confirmationUrl,
      `Visit the website: ${websiteUrl}`,
      `Contact: ${contactUrl}`,
      '',
      'If you did not request this, you can ignore this email.',
    ].join('\n'),
    html: renderNewsletterConfirmationEmail({ confirmationUrl, websiteUrl, contactUrl }),
  })
}

export function sendPublicationAnnouncement(
  email: string,
  unsubscribeToken: string,
  publication: PublicationEmail,
  idempotencyKey: string,
) {
  const publicationUrl = siteUrl(`/publications/${encodeURIComponent(publication.slug)}`)
  const websiteUrl = siteUrl('/')
  const contactUrl = siteUrl('/contact')
  const unsubscribeUrl = siteUrl(
    `/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
  )
  const coverUrl = publication.coverPath
    ? siteUrl(`/newsletter/publications/${encodeURIComponent(publication.id)}/cover`)
    : null

  return sendEmail({
    to: email,
    subject: `New publication: ${publication.title}`,
    idempotencyKey,
    text: [
      `A new publication from THE WHY SERIES: ${publication.title}`,
      ...(publication.issueNumber?.trim() ? [`Edition ${publication.issueNumber.trim()}`] : []),
      publication.description,
      '',
      `Read it: ${publicationUrl}`,
      `Visit the website: ${websiteUrl}`,
      `Contact: ${contactUrl}`,
      '',
      `Unsubscribe from publication announcements: ${unsubscribeUrl}`,
    ].join('\n'),
    html: renderPublicationAnnouncementEmail({
      publication: {
        title: publication.title,
        description: publication.description,
        edition: publication.issueNumber,
        coverUrl,
      },
      publicationUrl,
      websiteUrl,
      contactUrl,
      unsubscribeUrl,
    }),
  })
}
