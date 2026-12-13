import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '3mb',
    },
  },
  typescript: {
    ignoreBuildErrors: false,
  },
}

export default nextConfig
