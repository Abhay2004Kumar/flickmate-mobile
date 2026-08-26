'use client'

import { useDevice } from '@/hooks/use-device'
import { RouteSkeleton } from '@/components/route-skeleton'
import { DesktopHome } from '@/components/desktop/desktop-home'
import { MobileHome } from '@/components/mobile/mobile-home'

export default function HomePage() {
  const device = useDevice()
  if (device === undefined) return <RouteSkeleton />
  return device === 'mobile' ? <MobileHome /> : <DesktopHome />
}
