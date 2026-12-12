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

export function QuestionForm() {
  const [state, action, pending] = useActionState(submitQuestion, initialState)
  return (
    <form action={action} className="editorial-form">
      <div className="field full">
        <label htmlFor="question">Your question *</label>
        <textarea id="question" name="question" rows={3} maxLength={1200} required aria-describedby={state.errors?.question ? 'question-error' : undefined} />
        {state.errors?.question && <small id="question-error">{state.errors.question}</small>}
      </div>
      <div className="field full">
        <label htmlFor="context">Why are you asking? <span>Optional</span></label>
        <textarea id="context" name="context" rows={4} />
      </div>
      <div className="field">
        <label htmlFor="name">Name <span>Optional</span></label>
        <input id="name" name="name" autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="email">Email <span>Optional</span></label>
        <input id="email" name="email" type="email" autoComplete="email" />
        {state.errors?.email && <small>{state.errors.email}</small>}
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="honey" aria-hidden="true" />
      <div className="form-foot">
        <p>Your submission is private and will never be published automatically.</p>
        <button className="button lime" disabled={pending}>{pending ? 'Sending…' : 'Submit question'}</button>
      </div>
      <Status state={state} />
    </form>
  )
}

export function ContactForm() {
  const [state, action, pending] = useActionState(submitContact, initialState)
  return (
    <form action={action} className="editorial-form contact-form">
      <div className="field"><label htmlFor="contact-name">Name *</label><input id="contact-name" name="name" required autoComplete="name" />{state.errors?.name && <small>{state.errors.name}</small>}</div>
      <div className="field"><label htmlFor="contact-email">Email *</label><input id="contact-email" name="email" type="email" required autoComplete="email" />{state.errors?.email && <small>{state.errors.email}</small>}</div>
      <div className="field full"><label htmlFor="subject">Subject *</label><input id="subject" name="subject" required />{state.errors?.subject && <small>{state.errors.subject}</small>}</div>
      <div className="field full"><label htmlFor="message">Message *</label><textarea id="message" name="message" rows={7} required />{state.errors?.message && <small>{state.errors.message}</small>}</div>
      <input name="website" tabIndex={-1} autoComplete="off" className="honey" aria-hidden="true" />
      <div className="form-foot"><p>Messages are stored privately for the editorial team.</p><button className="button lime" disabled={pending}>{pending ? 'Sending…' : 'Send message'}</button></div>
      <Status state={state} />
    </form>
  )
}

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, initialState)

  return (
    <form action={action} className="newsletter-form">
      <label htmlFor="newsletter-email">Email address</label>
      <div className="newsletter-input-row">
        <input
          id="newsletter-email"
          name="newsletter-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          placeholder="you@example.com"
          required
        />
        <button className="button lime" type="submit" disabled={pending}>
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
      <p className="newsletter-feedback" role={state.status === 'error' ? 'alert' : 'status'}>
        {state.message || 'Updates about new publications and questions worth exploring.'}
      </p>
    </form>
  )
}
