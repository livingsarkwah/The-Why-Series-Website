import { ContactForm } from '@/components/Forms'
import Link from 'next/link'

export const metadata = { title: 'Contact — THE WHY SERIES' }

export default function ContactPage() {
  return (
    <main>
      <section className="contact-intro"><p className="eyebrow">Contact / Editorial desk</p><h1>Let&apos;s continue<br /><em>the conversation.</em></h1><p>For editorial enquiries, publication access, collaboration ideas or general messages, write to the team here. To propose a question for research, use the dedicated question form.</p></section>
      <section className="contact-layout"><div className="contact-aside"><p className="eyebrow light">Before you write</p><h2>Have a question<br />about Islam?</h2><p>Submit it through Explore so it enters the private editorial review workflow.</p><Link href="/explore#ask" className="text-link light">Ask a question <span>→</span></Link></div><ContactForm /></section>
    </main>
  )
}
