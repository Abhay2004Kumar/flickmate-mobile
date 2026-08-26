'use client'

import { useDevice } from '@/hooks/use-device'
import { RouteSkeleton } from '@/components/route-skeleton'
import { DesktopTvDetails } from '@/components/desktop/desktop-tv-details'
import { MobileTvDetails } from '@/components/mobile/mobile-tv-details'

export default function TVShowDetailPage() {
  const device = useDevice()
  if (device === undefined) return <RouteSkeleton />
  return device === 'mobile' ? <MobileTvDetails /> : <DesktopTvDetails />
}
