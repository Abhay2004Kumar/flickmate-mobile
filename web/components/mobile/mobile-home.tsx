'use client'

import { useSession } from 'next-auth/react'
import { MobileHero } from '@/components/mobile/mobile-hero'
import { MobileContentRow } from '@/components/mobile/mobile-content-row'
import { useTrending } from '@/hooks/use-trending'
import { useWatchlist } from '@/hooks/use-watchlist'
import { useHydratedWatchedIds } from '@/hooks/use-watched-store'

export function MobileHome() {
  const { status } = useSession()
  const { data: trending = [], isLoading: trendingLoading } = useTrending('all', 'week')
  const { data: watchlist = [] } = useWatchlist()
  const { ids: watchedIds, ready: watchedReady } = useHydratedWatchedIds()

  const featured = trending.find((item) => item.backdropUrl) ?? trending[0]
  const continueWatching = watchedReady
    ? watchlist.filter((item) => !watchedIds.has(`${item.mediaType}:${item.id}`))
    : watchlist

  return (
    <div className="bg-flickmate">
      <MobileHero item={featured} loading={trendingLoading} />

      <div className="flex flex-col gap-8 py-6">
        <MobileContentRow title="Trending This Week" items={trending} loading={trendingLoading} viewAllHref="/discover" />

        {status === 'authenticated' && continueWatching.length > 0 && (
          <MobileContentRow title="Continue Watching" items={continueWatching} viewAllHref="/watchlist" />
        )}
      </div>
    </div>
  )
}
