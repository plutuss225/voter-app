import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Voter Directory | Ward Management',
    short_name: 'VoterApp',
    description: 'Search and browse registered voters by ward.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf8f5',
    theme_color: '#d95424',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}
