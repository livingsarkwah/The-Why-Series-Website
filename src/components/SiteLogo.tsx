import Image from 'next/image'

/** Primary horizontal logo: green on paper, paper in dark mode. */
export function SiteLogo() {
  return (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet="/brand/logos/primary-horizontal-paper.svg" />
      <Image src="/brand/logos/primary-horizontal-green.svg" alt="The Why Series" width={548} height={234} loading="eager" />
    </picture>
  )
}
