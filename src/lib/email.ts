import 'server-only'

import { Resend } from 'resend'

type SendResult = { id: string | null; error: string | null }

type EmailConfiguration = { ok: false; error: string } | { ok: true; resend: Resend; from: string }

type PublicationEmail = {
  title: string
  description: string
  slug: string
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
  return new URL(path, origin).toString()
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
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
  return sendEmail({
    to: email,
    subject: 'Confirm your THE WHY SERIES newsletter subscription',
    idempotencyKey: `newsletter-confirmation/${token}`,
    text: [
      'Thanks for your interest in THE WHY SERIES.',
      'Confirm your subscription by opening this link:',
      confirmationUrl,
      '',
      'If you did not request this, you can ignore this email.',
    ].join('\n'),
    html: `<p>Thanks for your interest in THE WHY SERIES.</p><p><a href="${confirmationUrl}">Confirm your newsletter subscription</a></p><p>If you did not request this, you can ignore this email.</p>`,
  })
}

export function sendPublicationAnnouncement(
  email: string,
  unsubscribeToken: string,
  publication: PublicationEmail,
  idempotencyKey: string,
) {
  const title = escapeHtml(publication.title)
  const description = escapeHtml(publication.description)
  const publicationUrl = siteUrl(`/publications/${encodeURIComponent(publication.slug)}`)
  const unsubscribeUrl = siteUrl(
    `/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
  )

  return sendEmail({
    to: email,
    subject: `New publication: ${publication.title}`,
    idempotencyKey,
    text: [
      `A new publication from THE WHY SERIES: ${publication.title}`,
      publication.description,
      '',
      `Read it: ${publicationUrl}`,
      '',
      `Unsubscribe from publication announcements: ${unsubscribeUrl}`,
    ].join('\n'),
    html: `<p>A new publication from THE WHY SERIES:</p><h1>${title}</h1><p>${description}</p><p><a href="${publicationUrl}">Read the publication</a></p><hr><p><a href="${unsubscribeUrl}">Unsubscribe from publication announcements</a></p>`,
  })
}
