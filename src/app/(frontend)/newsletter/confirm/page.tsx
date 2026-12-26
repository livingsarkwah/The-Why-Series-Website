import Link from 'next/link'
import { confirmNewsletter } from '../actions'

export const dynamic = 'force-dynamic'

export default async function ConfirmNewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; result?: string }>
}) {
  const { token, result } = await searchParams
  const validToken = Boolean(token && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(token))
  const message =
    result === 'confirmed'
      ? 'Your subscription is confirmed. We will email you when a new publication is released.'
      : result === 'error'
        ? 'We could not confirm your subscription right now. Please try again later.'
        : result === 'invalid' || !validToken
          ? 'This confirmation link is invalid or has expired.'
          : 'Confirm your email address to receive publication announcements.'

  return (
    <main className="page-intro wrap">
      <h1>Confirm your subscription</h1>
      <p className="tws-lead">{message}</p>
      {validToken && !result && (
        <form action={confirmNewsletter}>
          <input type="hidden" name="token" value={token} />
          <button className="tws-button" type="submit">
            Confirm subscription
          </button>
        </form>
      )}
      <div className="button-row">
        <Link className="tws-button tws-button--secondary" href="/">Return to the home page</Link>
      </div>
    </main>
  )
}
