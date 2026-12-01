import { getStaticSecurityHeadersList } from './lib/security-transport.mjs'

const FALLBACK_SUPABASE_HOST = 'eucwoxjmjfqylyrqunwk.supabase.co'

function resolveSupabaseHostname() {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (url) {
      const { protocol, hostname } = new URL(url)
      if (protocol === 'https:' && hostname.endsWith('.supabase.co')) return hostname
    }
  } catch {
    // usa fallback
  }
  return FALLBACK_SUPABASE_HOST
}

const SUPABASE_HOST = resolveSupabaseHostname()

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: SUPABASE_HOST,
        pathname: '/storage/v1/object/public/Products/**',
      },
      {
        protocol: 'https',
        hostname: SUPABASE_HOST,
        pathname: '/storage/v1/object/public/category-icons/**',
      },
      // Imagens/banners salvos com URL absoluta do proprio dominio (ex.: home_banners em producao).
      {
        protocol: 'https',
        hostname: 'batatatopiacanga.com.br',
      },
      {
        protocol: 'https',
        hostname: 'www.batatatopiacanga.com.br',
      },
      // Banners sugeridos nas campanhas do admin.
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: getStaticSecurityHeadersList(),
      },
    ]
  },
}

export default nextConfig
