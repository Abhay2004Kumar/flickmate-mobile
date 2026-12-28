'use client'

import { Suspense } from 'react'
import { useDevice } from '@/hooks/use-device'
import { RouteSkeleton } from '@/components/route-skeleton'
import { DesktopSearchContent, DesktopSearchLoading } from '@/components/desktop/desktop-search'
import { MobileSearchContent } from '@/components/mobile/mobile-search'

function SearchBranch() {
  const device = useDevice()
  if (device === undefined) return <RouteSkeleton />
  return device === 'mobile' ? <MobileSearchContent /> : <DesktopSearchContent />
}

export default function SearchPage() {
  return (
    <Suspense fallback={<DesktopSearchLoading />}>
      <SearchBranch />
    </Suspense>
  )
}
