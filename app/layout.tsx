import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { LanguageProvider } from '@/components/LanguageProvider'
import { PwaRegister } from '@/components/PwaRegister'
import { QueryProvider } from '@/components/QueryProvider'
import { VoterCardScanner } from '@/components/VoterCardScanner'
import './globals.css'

export const metadata: Metadata = {
  title: 'Voter Directory | Ward Management',
  description: 'Search and browse registered voters by ward.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'VoterApp',
  },
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <QueryProvider>
          <LanguageProvider>
            {children}
            <VoterCardScanner />
            <PwaRegister />
            {process.env.NODE_ENV === 'production' && <Analytics />}
          </LanguageProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
