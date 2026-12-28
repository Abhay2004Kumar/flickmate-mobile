'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Bookmark } from 'lucide-react'
import { MobileMediaListItem } from '@/components/mobile/mobile-media-list-item'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import { useRemoveFromWatchlist, useWatchlist } from '@/hooks/use-watchlist'
import { setWatched, useHydratedWatchedIds } from '@/hooks/use-watched-store'

type FilterType = 'all' | 'movie' | 'tv'

export function MobileWatchlistContent() {
  const { status } = useSession()
  const router = useRouter()
  const { data: watchlist = [], isLoading } = useWatchlist()
  const removeMutation = useRemoveFromWatchlist()
  const { ids: watchedIds } = useHydratedWatchedIds()
  const [filterType, setFilterType] = useState<FilterType>('all')

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/signup')
  }, [status, router])

  const filtered = useMemo(() => {
    if (filterType === 'all') return watchlist
    return watchlist.filter((item) => item.mediaType === filterType)
  }, [watchlist, filterType])

  return (
    <div className="bg-flickmate min-h-screen px-4 pt-4">
      <h1 className="text-xl font-bold text-flickmate flex items-center gap-2 mb-1">
        <Bookmark className="w-5 h-5 text-flickmate-red" />
        My Watchlist
      </h1>
      <p className="text-xs text-flickmate-muted mb-4">
        {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
      </p>

      <div className="flex gap-2 mb-2">
        {(['all', 'movie', 'tv'] as FilterType[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilterType(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
              filterType === f
                ? 'bg-flickmate-red border-flickmate-red text-white'
                : 'bg-flickmate-secondary border-flickmate text-flickmate-secondary'
            }`}
          >
            {f === 'all' ? 'All' : f === 'movie' ? 'Movies' : 'TV Shows'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 mt-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 px-4">
          <Bookmark className="w-10 h-10 text-flickmate-muted mx-auto mb-3" />
          <p className="text-sm text-flickmate-muted">
            {watchlist.length === 0 ? 'Your watchlist is empty.' : 'No matching items.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-flickmate">
          {filtered.map((item) => (
            <MobileMediaListItem
              key={`${item.mediaType}-${item.id}`}
              media={item}
              watched={watchedIds.has(`${item.mediaType}:${item.id}`)}
              onToggleWatched={() => setWatched(item.mediaType, item.id, !watchedIds.has(`${item.mediaType}:${item.id}`))}
              onRemove={() => removeMutation.mutate({ id: item.id, mediaType: item.mediaType })}
              removePending={removeMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  )
}
