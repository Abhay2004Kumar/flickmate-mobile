'use client'

import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { motion, useReducedMotion } from 'framer-motion'
import Image from 'next/image'
import { Bookmark, Loader2, Star } from 'lucide-react'
import type { NormalizedMedia } from '@/lib/media'
import { useAddToWatchlist, useRemoveFromWatchlist, useWatchlist } from '@/hooks/use-watchlist'

interface MobileMovieCardProps {
  media: NormalizedMedia
  priority?: boolean
  className?: string
}

export function MobileMovieCard({ media, priority, className = '' }: MobileMovieCardProps) {
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const { status } = useSession()
  const { data: watchlist } = useWatchlist()
  const addMutation = useAddToWatchlist()
  const removeMutation = useRemoveFromWatchlist()

  const href = media.mediaType === 'movie' ? `/movies/${media.id}` : `/tv/${media.id}`
  const isInWatchlist = watchlist?.some((item) => item.id === media.id && item.mediaType === media.mediaType) ?? false
  const watchlistPending = addMutation.isPending || removeMutation.isPending

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (status !== 'authenticated' || watchlistPending) return
    if (isInWatchlist) removeMutation.mutate({ id: media.id, mediaType: media.mediaType })
    else addMutation.mutate({ id: media.id, mediaType: media.mediaType })
  }

  return (
    <motion.div
      role="link"
      tabIndex={0}
      onClick={() => router.push(href)}
      onKeyDown={(e) => e.key === 'Enter' && router.push(href)}
      whileTap={reducedMotion ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`flex flex-col gap-1.5 cursor-pointer ${className}`}
    >
      <div className="relative w-full aspect-[2/3] rounded-lg overflow-hidden bg-flickmate-tertiary border border-flickmate">
        {media.posterUrl ? (
          <Image
            src={media.posterUrl}
            alt={media.title}
            fill
            sizes="(max-width: 480px) 42vw, 200px"
            priority={priority}
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-flickmate-muted text-xs text-center px-2">
            {media.title}
          </div>
        )}

        {media.voteAverage > 0 && (
          <div className="absolute top-1.5 left-1.5 flex items-center gap-0.5 bg-black/70 backdrop-blur-sm rounded px-1.5 py-0.5 text-[11px] font-medium text-flickmate-gold">
            <Star className="w-2.5 h-2.5 fill-flickmate-gold text-flickmate-gold" />
            {media.voteAverage.toFixed(1)}
          </div>
        )}

        {status === 'authenticated' && (
          <button
            type="button"
            onClick={handleToggleWatchlist}
            disabled={watchlistPending}
            aria-label={isInWatchlist ? `Remove ${media.title} from watchlist` : `Add ${media.title} to watchlist`}
            className="absolute top-1.5 right-1.5 flex items-center justify-center w-7 h-7 rounded-full bg-black/70 backdrop-blur-sm"
          >
            {watchlistPending ? (
              <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
            ) : (
              <Bookmark className={`w-3.5 h-3.5 text-white ${isInWatchlist ? 'fill-flickmate-red text-flickmate-red' : ''}`} />
            )}
          </button>
        )}
      </div>

      <div>
        <p className="text-sm font-medium text-flickmate truncate">{media.title}</p>
        <p className="text-xs text-flickmate-muted">{media.year || 'TBA'}</p>
      </div>
    </motion.div>
  )
}
