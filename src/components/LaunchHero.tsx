'use client'

// LAUNCH MODE: the pre-launch home page opening. Delete this file with launch mode.

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Arm } from '@/components/Arm'
import { Lines } from '@/components/Editorial'
import { pictures } from '@/lib/pictures'

const questions = [
  'Why do Muslims pray five times a day?',
  'Why do Muslim women wear the hijab?',
  'Why does Allah allow suffering?',
  'Why don\u2019t some Muslims shake hands with the opposite gender?',
  'Why do Muslims believe the Qur\u2019an is the Word of God?',
]

const retryMs = 3_000
const resyncMs = 5 * 60_000

// A server time, and when it arrived on the browser's monotonic timer. It outlives
// the component, so returning to a cached home page does not restart the
// countdown from an old time.
let clock = { server: 0, receivedAt: 0 }

const currentTime = () => clock.server + performance.now() - clock.receivedAt

function updateClock(serverNow: number) {
  // Delivery takes time, so a received time is always slightly behind. Keep
  // whichever reading is furthest ahead; it is the closest to the server's.
  if (serverNow <= currentTime()) return
  let receivedAt = performance.now()
  if (clock.server === 0) {
    // On a first load, count from the response, not from the later hydration.
    const [page] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    if (page && new URL(page.name).pathname === '/') receivedAt = page.responseStart
  }
  clock = { server: serverNow, receivedAt }
}

function timeLeft(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000))
  return {
    days: Math.floor(seconds / 86_400),
    hours: Math.floor(seconds / 3_600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  }
}

function spoken({ days, hours, minutes }: ReturnType<typeof timeLeft>) {
  const parts = ([[days, 'day'], [hours, 'hour'], [minutes, 'minute']] as const)
    .filter(([amount]) => amount > 0)
    .map(([amount, unit]) => `${amount} ${unit}${amount === 1 ? '' : 's'}`)
  return parts.length ? `Launching in ${parts.join(', ')}.` : 'Launching in less than a minute.'
}

function Countdown({ serverNow, launchAt }: { serverNow: number; launchAt: number }) {
  const router = useRouter()
  // The first render repeats the server's numbers, so nothing moves on hydration.
  const [now, setNow] = useState(serverNow)

  useEffect(() => updateClock(serverNow), [serverNow])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const current = currentTime()
      const left = launchAt - current
      setNow(current)
      if (left > 0) {
        timer = setTimeout(tick, left % 1000 || 1000)
      } else {
        // The server decides. Ask again until it replaces this hero.
        router.refresh()
        timer = setTimeout(tick, retryMs)
      }
    }
    tick()

    // Timers can pause while a device sleeps, so fetch the server's time again.
    const resync = () => {
      if (document.visibilityState === 'visible') router.refresh()
    }
    const interval = setInterval(resync, resyncMs)
    document.addEventListener('visibilitychange', resync)
    return () => {
      clearTimeout(timer)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', resync)
    }
  }, [launchAt, router])

  const left = timeLeft(launchAt - now)
  const units = [
    ['Days', left.days],
    ['Hours', left.hours],
    ['Minutes', left.minutes],
    ['Seconds', left.seconds],
  ] as const

  return (
    <div className="rise">
      <div className="countdown" aria-hidden="true">
        {units.map(([label, amount]) => (
          <div key={label}>
            <span className="countdown-number">
              {[...String(amount).padStart(2, '0')].map((digit, i) => <span key={i}>{digit}</span>)}
            </span>
            <span className="countdown-label">{label}</span>
          </div>
        ))}
      </div>
      {/* Has no seconds, so it changes at most once a minute */}
      <p className="sr-only" aria-live="polite">{spoken(left)}</p>
    </div>
  )
}

export function LaunchHero({ serverNow, launchAt }: { serverNow: number; launchAt: number }) {
  return (
    <section className="hero launch-hero tws-inverse tws-textured">
      <div className="launch-opening">
        <div className="wrap">
          <div className="hero-words">
            <h1 className="tws-display-xl"><Lines lines={['Launching', 'Friday', '1 January']} /></h1>
            <p className="tws-lead rise">Understanding Islam, one question at a time.</p>
            <Countdown serverNow={serverNow} launchAt={launchAt} />
            <div className="button-row rise">
              <Link className="tws-button" href="/explore#ask">Ask a question</Link>
              <a className="tws-button tws-button--secondary" href="#newsletter">Get notified</a>
            </div>
          </div>
        </div>
        <div className="hero-window" data-progress="">
          <Arm />
          <div className="hero-photo"><Image src={pictures.courtyard.src} alt={pictures.courtyard.alt} fill priority sizes="(max-width: 760px) 90vw, 50vw" /></div>
        </div>
      </div>
      <div className="launch-questions">
        <h2>Questions we hear</h2>
        <div>
          <ul className="ruled-list">
            {questions.map((question) => <li key={question}>{question}</li>)}
          </ul>
          <p>Our first answer goes up on launch day.</p>
        </div>
      </div>
    </section>
  )
}
