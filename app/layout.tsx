import type { Metadata, Viewport } from 'next'
import { donationsEnabled } from '@/lib/donation'
import localFont from 'next/font/local'
import { Providers } from '@/components/providers'
import { AppShell } from '@/components/app-shell'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import './cinema.css'
import './browse.css'
import './reviews.css'

const geistSans = localFont({
  src: '../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2',
  variable: '--font-geist-sans',
  weight: '100 900',
})

export const metadata: Metadata = {
  title: 'FlickMate - Discover Amazing Movies & TV Shows',
  description: 'Your ultimate destination for movie and TV show discovery, reviews, and recommendations',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} font-sans antialiased dark`}>
        <Providers>
          <AppShell canDonate={donationsEnabled()}>{children}</AppShell>
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}
