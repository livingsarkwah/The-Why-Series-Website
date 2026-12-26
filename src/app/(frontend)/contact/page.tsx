import { PageOpening, PageTransition } from '@/components/Editorial'
import { pictures } from '@/lib/pictures'
import { ContactForm } from '@/components/Forms'
import Link from 'next/link'

export const metadata = { title: 'Contact' }

export default function ContactPage() {
  return (
    <PageTransition>
    <main>
      <PageOpening
        lines={['Let\u2019s continue', 'the conversation']}
        lead="For editorial enquiries, publication access, collaboration ideas or general messages, write to the team here."
        picture={pictures.spandrel}
      />
      <section className="split">
        <div className="tws-inverse tws-textured stack">
          <h2>Have a question about Islam?</h2>
          <p>Submit it through Explore so it enters the private editorial review workflow.</p>
          <p><Link href="/explore#ask">Ask a question</Link></p>
        </div>
        <div className="split-form"><ContactForm /></div>
      </section>
    </main>
    </PageTransition>
  )
}
