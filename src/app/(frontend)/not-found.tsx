import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="page-intro wrap">
      <h1>Page not found</h1>
      <p className="tws-lead">The page you&apos;re looking for doesn&apos;t exist or has been moved.</p>
      <div className="button-row"><Link className="tws-button" href="/">Go to the home page</Link></div>
    </main>
  )
}
