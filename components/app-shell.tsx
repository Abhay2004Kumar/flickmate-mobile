'use client'

import { usePathname } from 'next/navigation'
import { useDevice } from '@/hooks/use-device'
import { Navbar } from '@/components/layout/navbar'
import Footer from '@/components/footer'
import { MobileHeader } from '@/components/mobile/mobile-header'
import { MobileBottomNav } from '@/components/mobile/mobile-bottom-nav'

// Routes with a dedicated, bespoke mobile screen (components/mobile/*) — these
// are designed as continuous native-app scrolls that end at the bottom nav,
// so they intentionally have no Footer. Every other route still renders its
// pre-mobile-redesign content as-is, which was authored assuming a Footer
// closes the page — so it keeps getting one on mobile too.
const NO_FOOTER_MOBILE_PATTERNS = [/^\/$/, /^\/movies\/[^/]+$/, /^\/tv\/[^/]+$/, /^\/search$/, /^\/watchlist$/]

export function AppShell({ children }: { children: React.ReactNode }) {
  const device = useDevice()
  const pathname = usePathname()

  // Unknown only on the initial SSR/hydration render — never guess a chrome,
  // just render the content with no surrounding nav until it resolves.
  if (device === undefined) {
    return <main className="min-h-screen">{children}</main>
  }

  if (device === 'mobile') {
    const showFooter = !NO_FOOTER_MOBILE_PATTERNS.some((pattern) => pattern.test(pathname))
    return (
      <>
        <MobileHeader />
        <main className="min-h-screen pb-[calc(4rem+env(safe-area-inset-bottom))]">
          {children}
          {showFooter && <Footer />}
        </main>
        <MobileBottomNav />
      </>
    )
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen">{children}</main>
      <Footer />
    </>
  )
}
