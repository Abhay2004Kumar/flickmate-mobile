'use client'

import { useDevice } from '@/hooks/use-device'
import { RouteSkeleton } from '@/components/route-skeleton'
import { DesktopMovieDetails } from '@/components/desktop/desktop-movie-details'
import { MobileMovieDetails } from '@/components/mobile/mobile-movie-details'

export default function MovieDetailPage() {
  const device = useDevice()
  if (device === undefined) return <RouteSkeleton />
  return device === 'mobile' ? <MobileMovieDetails /> : <DesktopMovieDetails />
}
