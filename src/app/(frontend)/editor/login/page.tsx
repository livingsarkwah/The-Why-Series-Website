import Link from 'next/link'
import { LoginForm } from './LoginForm'

export default function EditorLoginPage() {
  return (
    <main className="editor-shell">
      <section className="editor-login">
        <Link href="/" className="back-link">← THE WHY SERIES</Link>
        <p className="eyebrow">Editorial workspace</p>
        <h1>Sign in to<br /><em>the studio.</em></h1>
        <p>Access is limited to accounts granted editorial access.</p>
        <LoginForm />
      </section>
    </main>
  )
}
