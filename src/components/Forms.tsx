'use client'

import { useActionState } from 'react'
import {
  submitContact,
  submitQuestion,
  subscribeNewsletter,
  type FormState,
} from '@/app/(frontend)/actions'

const initialState: FormState = { status: 'idle', message: '' }

function Status({ state }: { state: FormState }) {
  if (state.status === 'idle') return null
  return <p className={`form-status ${state.status}`} role="status">{state.message}</p>
}

function Field({
  id,
  name = id,
  label,
  optional = false,
  hint,
  error,
  full = false,
  rows,
  ...input
}: {
  id: string
  name?: string
  label: string
  optional?: boolean
  hint?: string
  error?: string
  full?: boolean
  rows?: number
  type?: string
  required?: boolean
  maxLength?: number
  autoComplete?: string
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  const props = { id, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, ...input }
  return (
    <div className={full ? 'tws-field full' : 'tws-field'}>
      <label htmlFor={id}>{label}{optional && <span className="optional"> (optional)</span>}</label>
      {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      {hint && <p className="tws-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${id}-error`}>Error: {error}</p>}
    </div>
  )
}

export function QuestionForm() {
  const [state, action, pending] = useActionState(submitQuestion, initialState)
  return (
    <form action={action} className="editorial-form">
      <Field id="question" label="Your question" hint="Write it the way you would say it. Up to 1,200 characters." rows={3} maxLength={1200} required full error={state.errors?.question} />
      <Field id="context" label="Why are you asking?" hint="A little background helps us understand what you want to know." optional rows={4} full error={state.errors?.context} />
      <Field id="name" label="Name" optional autoComplete="name" error={state.errors?.name} />
      <Field id="email" label="Email" optional type="email" autoComplete="email" error={state.errors?.email} />
      <input name="website" tabIndex={-1} autoComplete="off" className="honey" aria-hidden="true" />
      <div className="form-foot">
        <p className="meta">Your submission is private and will never be published automatically.</p>
        <button className="tws-button" disabled={pending}>{pending ? 'Sending…' : 'Send your question'}</button>
      </div>
      <Status state={state} />
    </form>
  )
}

export function ContactForm() {
  const [state, action, pending] = useActionState(submitContact, initialState)
  return (
    <form action={action} className="editorial-form">
      <Field id="contact-name" name="name" label="Name" required autoComplete="name" error={state.errors?.name} />
      <Field id="contact-email" name="email" label="Email" type="email" required autoComplete="email" error={state.errors?.email} />
      <Field id="subject" label="Subject" required full error={state.errors?.subject} />
      <Field id="message" label="Message" rows={7} required full error={state.errors?.message} />
      <input name="website" tabIndex={-1} autoComplete="off" className="honey" aria-hidden="true" />
      <div className="form-foot">
        <p className="meta">Messages are stored privately for the editorial team.</p>
        <button className="tws-button" disabled={pending}>{pending ? 'Sending…' : 'Send message'}</button>
      </div>
      <Status state={state} />
    </form>
  )
}

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, initialState)
  const failed = state.status === 'error'

  return (
    <form action={action} className="tws-field">
      <label htmlFor="newsletter-email">Email address</label>
      <div className="newsletter-row">
        <input
          id="newsletter-email"
          name="newsletter-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          aria-invalid={failed ? true : undefined}
          aria-describedby="newsletter-feedback"
        />
        <button className="tws-button" type="submit" disabled={pending}>
          {pending ? 'Subscribing…' : 'Subscribe'}
        </button>
      </div>
      <input
        name="newsletter-website"
        tabIndex={-1}
        autoComplete="off"
        className="honey"
        aria-hidden="true"
      />
      <p id="newsletter-feedback" className={failed ? 'field-error' : 'tws-hint'} role={failed ? 'alert' : 'status'}>
        {state.message ? (failed ? `Error: ${state.message}` : state.message) : 'We will send a link to confirm your address.'}
      </p>
    </form>
  )
}
