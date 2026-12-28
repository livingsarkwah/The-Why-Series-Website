// LAUNCH MODE: the single source of truth. Search the project for "LAUNCH MODE"
// to find every place that uses this file.

const defaultLaunchAt = '2027-01-01T14:00:00Z'
const configuredLaunchTime = Date.parse(process.env.NEXT_PUBLIC_LAUNCH_AT ?? '')

/** The launch moment in epoch milliseconds. A missing or invalid setting uses the default. */
export const LAUNCH_AT = Number.isNaN(configuredLaunchTime)
  ? Date.parse(defaultLaunchAt)
  : configuredLaunchTime

export const launchDescription =
  'THE WHY SERIES launches Friday 1 January. Understanding Islam, one question at a time.'

export type LaunchOverride = 'pre' | 'live' | undefined

/** Reads the `?launch=pre` / `?launch=live` testing switch. Always ignored outside development. */
export function launchOverride(value: string | string[] | null | undefined): LaunchOverride {
  if (process.env.NODE_ENV !== 'development') return undefined
  return value === 'pre' || value === 'live' ? value : undefined
}

/** Call this on the server only, so the visitor's clock is never used. */
export function isLaunched(override?: LaunchOverride) {
  if (override) return override === 'live'
  return Date.now() >= LAUNCH_AT
}

/**
 * The publication visibility filter: `.lte('publication_date', publicationsDueBy(override))`.
 * Nothing is due before the launch; after it, everything dated today (UTC) or earlier is.
 */
export function publicationsDueBy(override?: LaunchOverride) {
  if (!isLaunched(override)) return '-infinity' // Postgres: earlier than every date
  return new Date(Math.max(Date.now(), LAUNCH_AT)).toISOString().slice(0, 10)
}
