'use client'

import { useDevice } from '@/hooks/use-device'
import { RouteSkeleton } from '@/components/route-skeleton'
import { DesktopWatchlist } from '@/components/desktop/desktop-watchlist'
import { MobileWatchlistContent } from '@/components/mobile/mobile-watchlist'

export default function WatchlistPage() {
  const device = useDevice()
  if (device === undefined) return <RouteSkeleton />
  return device === 'mobile' ? <MobileWatchlistContent /> : <DesktopWatchlist />
}
