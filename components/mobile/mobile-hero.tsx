'use client'

import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useSession } from 'next-auth/react'
import { Bookmark, Check, Loader2, PlayCircle, Star } from 'lucide-react'
import type { NormalizedMedia } from '@/lib/media'
import { MOVIE_GENRES, TV_GENRES } from '@/lib/genres'
import { useAddToWatchlist, useRemoveFromWatchlist, useWatchlist } from '@/hooks/use-watchlist'
import { useTrailerDialog } from '@/hooks/use-trailer-dialog'
import { MobileTrailerDialog } from '@/components/mobile/mobile-trailer-dialog'
import { MotionPress } from '@/components/ui/motion-press'

export function MobileHero({ item, loading }: { item: NormalizedMedia | undefined; loading?: boolean }) {
  const router = useRouter()
  const { status } = useSession()
  const { data: watchlist } = useWatchlist()
  const addMutation = useAddToWatchlist()
  const removeMutation = useRemoveFromWatchlist()

  const trailer = useTrailerDialog(item?.mediaType ?? 'movie', item?.id ?? 0)

  if (loading || !item) {
    return <div className="w-full aspect-[3/4] bg-flickmate-tertiary animate-pulse" />
  }

  const genreMap = item.mediaType === 'movie' ? MOVIE_GENRES : TV_GENRES
  const genreNames = item.genreIds.map((id) => genreMap[id]).filter(Boolean).slice(0, 3)
  const href = item.mediaType === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
  const isInWatchlist = watchlist?.some((w) => w.id === item.id && w.mediaType === item.mediaType) ?? false
  const watchlistPending = addMutation.isPending || removeMutation.isPending

  const handleToggleWatchlist = () => {
    if (status !== 'authenticated') {
      router.push('/auth/signup')
      return
    }
    if (watchlistPending) return
    if (isInWatchlist) removeMutation.mutate({ id: item.id, mediaType: item.mediaType })
    else addMutation.mutate({ id: item.id, mediaType: item.mediaType })
  }

  return (
    <>
      <div className="relative w-full aspect-[3/4]">
        {(item.backdropUrl || item.posterUrl) && (
          <Image
            src={item.backdropUrl || item.posterUrl!}
            alt={item.title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/50 to-transparent" />

        <button
          type="button"
          onClick={() => router.push(href)}
          aria-label={`Open ${item.title}`}
          className="absolute inset-0"
        />

        <div className="absolute inset-x-0 bottom-0 p-4 pointer-events-none">
          {item.voteAverage > 0 && (
            <div className="flex items-center gap-1.5 text-flickmate-gold text-sm font-medium mb-1.5">
              <Star className="w-4 h-4 fill-flickmate-gold" />
              {item.voteAverage.toFixed(1)}
              {item.year && <span className="text-flickmate-muted ml-1">&bull; {item.year}</span>}
            </div>
          )}

          <h1 className="text-2xl font-bold text-flickmate mb-1 line-clamp-2">{item.title}</h1>

          {genreNames.length > 0 && (
            <p className="text-xs text-flickmate-secondary mb-2">{genreNames.join(' · ')}</p>
          )}

          <p className="text-sm text-flickmate-secondary line-clamp-2 mb-4">{item.overview}</p>

          <div className="flex items-center gap-2.5 pointer-events-auto">
            <MotionPress className="flex-1">
              <button
                type="button"
                onClick={trailer.openTrailer}
                className="w-full flex items-center justify-center gap-2 h-12 rounded-xl bg-flickmate-red text-white font-semibold text-sm"
              >
                <PlayCircle className="w-5 h-5" />
                Watch Trailer
              </button>
            </MotionPress>
            <MotionPress>
              <button
                type="button"
                onClick={handleToggleWatchlist}
                disabled={watchlistPending}
                aria-label={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
                className="flex items-center justify-center h-12 w-12 rounded-xl bg-white/15 backdrop-blur-sm text-white"
              >
                {watchlistPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isInWatchlist ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <Bookmark className="w-5 h-5" />
                )}
              </button>
            </MotionPress>
          </div>
        </div>
      </div>

      <MobileTrailerDialog
        open={trailer.open}
        onOpenChange={trailer.setOpen}
        loading={trailer.loading}
        trailerKey={trailer.trailerKey}
        title={item.title}
      />
    </>
  )
}
