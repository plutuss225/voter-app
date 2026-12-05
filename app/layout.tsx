import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { LanguageProvider } from '@/components/LanguageProvider'
import { PwaInstallPrompt } from '@/components/PwaInstallPrompt'
import { PwaRegister } from '@/components/PwaRegister'
import { QueryProvider } from '@/components/QueryProvider'
import { SplashScreen } from '@/components/SplashScreen'
import './globals.css'

export const metadata: Metadata = {
  title: 'Voter Information System',
  description: 'Search and browse registered voters by ward.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Voter App',
  },
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        url: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
    apple: [
      {
        url: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: '#FF7900',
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
            <SplashScreen />
            <PwaInstallPrompt />
            <PwaRegister />
            {process.env.NODE_ENV === 'production' && <Analytics />}
          </LanguageProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
