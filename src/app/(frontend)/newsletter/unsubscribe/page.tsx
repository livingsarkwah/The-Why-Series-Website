import Link from 'next/link'
import { unsubscribeNewsletter } from '../actions'

export const dynamic = 'force-dynamic'

export default async function UnsubscribeNewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; result?: string }>
}) {
  const { token, result } = await searchParams
  const validToken = Boolean(token && token.length <= 255)
  const message =
    result === 'unsubscribed'
      ? 'You have been unsubscribed from publication announcements.'
      : result === 'error'
        ? 'We could not process your request right now. Please try again later.'
        : result === 'invalid' || !validToken
          ? 'This unsubscribe link is invalid or has expired.'
          : 'Confirm that you want to stop receiving publication announcements.'

  return (
    <main className="page-intro">
      <p className="eyebrow">Newsletter</p>
      <h1>
        Update your
        <br />
        <em>preferences.</em>
      </h1>
      <p>{message}</p>
      {validToken && !result && (
        <form action={unsubscribeNewsletter}>
          <input type="hidden" name="token" value={token} />
          <button className="button lime" type="submit">
            Unsubscribe
          </button>
        </form>
      )}
      <Link className="button lime" href="/">
        Return to THE WHY SERIES
      </Link>
    </main>
  )
}
