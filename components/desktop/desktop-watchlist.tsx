'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Bookmark, Grid, List, Search } from 'lucide-react'
import { PageShell } from '@/components/layout/page-shell'
import { MediaCard } from '@/components/media/media-card'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import { MediaListRow } from '@/components/media/media-list-row'
import { EmptyState } from '@/components/media/empty-state'
import { StaggerGroup, StaggerItem } from '@/components/ui/fade-in'
import { useRemoveFromWatchlist, useWatchlist, type WatchlistMedia } from '@/hooks/use-watchlist'
import { setWatched, useHydratedWatchedIds } from '@/hooks/use-watched-store'

type SortKey = 'addedAt:desc' | 'addedAt:asc' | 'title:asc' | 'title:desc' | 'rating:desc' | 'rating:asc'

export function DesktopWatchlist() {
  const { status } = useSession()
  const router = useRouter()
  const { data: watchlist = [], isLoading } = useWatchlist()
  const removeMutation = useRemoveFromWatchlist()

  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'movie' | 'tv'>('all')
  const [filterWatched, setFilterWatched] = useState<'all' | 'watched' | 'unwatched'>('all')
  const [sortBy, setSortBy] = useState<SortKey>('addedAt:desc')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const { ids: watchedIds } = useHydratedWatchedIds()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signup')
    }
  }, [status, router])

  const toggleWatched = async (item: WatchlistMedia) => {
    const key = `${item.mediaType}:${item.id}`
    const nextWatched = !watchedIds.has(key)
    // Persisted locally (localStorage) since the backend's per-item `watched`
    // PUT is a stub that never actually saves — see app/api/watchlist/[id]/route.ts.
    setWatched(item.mediaType, item.id, nextWatched)
    try {
      await fetch(`/api/watchlist/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ watched: nextWatched }),
      })
    } catch {
      // Non-fatal: the local toggle above is what the user actually sees.
    }
  }

  const filtered = useMemo(() => {
    let result = [...watchlist]

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter((item) => item.title.toLowerCase().includes(q) || item.overview.toLowerCase().includes(q))
    }

    if (filterType !== 'all') {
      result = result.filter((item) => item.mediaType === filterType)
    }

    if (filterWatched !== 'all') {
      result = result.filter((item) => {
        const isWatched = watchedIds.has(`${item.mediaType}:${item.id}`)
        return filterWatched === 'watched' ? isWatched : !isWatched
      })
    }

    const [field, order] = sortBy.split(':') as [string, 'asc' | 'desc']
    result.sort((a, b) => {
      let cmp = 0
      if (field === 'title') cmp = a.title.localeCompare(b.title)
      else if (field === 'rating') cmp = a.voteAverage - b.voteAverage
      else cmp = new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime()
      return order === 'desc' ? -cmp : cmp
    })

    return result
  }, [watchlist, searchQuery, filterType, filterWatched, sortBy, watchedIds])

  const hasActiveFilters = Boolean(searchQuery) || filterType !== 'all' || filterWatched !== 'all'

  return (
    <div className="bg-flickmate min-h-screen">
      <PageShell>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-section-title text-flickmate flex items-center gap-3 mb-1">
              <Bookmark className="w-7 h-7 text-flickmate-red" />
              My Watchlist
            </h1>
            <p className="text-flickmate-secondary text-sm">
              {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
              {watchlist.length !== filtered.length && ` of ${watchlist.length} total`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className={viewMode === 'grid' ? 'bg-flickmate-red hover:bg-flickmate-red-hover text-white border-0' : 'border-flickmate text-flickmate-secondary'}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
              className={viewMode === 'list' ? 'bg-flickmate-red hover:bg-flickmate-red-hover text-white border-0' : 'border-flickmate text-flickmate-secondary'}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <div className="relative lg:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-flickmate-muted" />
            <Input
              placeholder="Search watchlist..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-flickmate-secondary border-flickmate text-flickmate"
            />
          </div>

          <Select value={filterType} onValueChange={(v) => setFilterType(v as typeof filterType)}>
            <SelectTrigger>
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="movie">Movies</SelectItem>
              <SelectItem value="tv">TV Shows</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterWatched} onValueChange={(v) => setFilterWatched(v as typeof filterWatched)}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="watched">Watched</SelectItem>
              <SelectItem value="unwatched">Not Watched</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
            <SelectTrigger>
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="addedAt:desc">Recently Added</SelectItem>
              <SelectItem value="addedAt:asc">Oldest Added</SelectItem>
              <SelectItem value="title:asc">Title A-Z</SelectItem>
              <SelectItem value="title:desc">Title Z-A</SelectItem>
              <SelectItem value="rating:desc">Highest Rated</SelectItem>
              <SelectItem value="rating:asc">Lowest Rated</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
            {Array.from({ length: 10 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title={hasActiveFilters ? 'No matching items' : 'Your watchlist is empty'}
            description={
              hasActiveFilters
                ? 'Try adjusting your filters or search terms'
                : 'Start adding movies and TV shows to keep track of what you want to watch'
            }
            actionLabel={!hasActiveFilters ? 'Discover Content' : undefined}
            onAction={!hasActiveFilters ? () => router.push('/discover') : undefined}
          />
        ) : viewMode === 'grid' ? (
          <StaggerGroup className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
            {filtered.map((item) => (
              <StaggerItem key={`${item.mediaType}-${item.id}`}>
                <MediaCard media={item} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <MediaListRow
                key={`${item.mediaType}-${item.id}`}
                media={item}
                watched={watchedIds.has(`${item.mediaType}:${item.id}`)}
                onToggleWatched={() => toggleWatched(item)}
                onRemove={() => removeMutation.mutate({ id: item.id, mediaType: item.mediaType })}
                removePending={removeMutation.isPending}
              />
            ))}
          </div>
        )}

        {!isLoading && watchlist.length === 0 && (
          <div className="text-center mt-6">
            <Link href="/discover" className="text-flickmate-red hover:underline text-sm">
              Discover something to add &rarr;
            </Link>
          </div>
        )}
      </PageShell>
    </div>
  )
}
