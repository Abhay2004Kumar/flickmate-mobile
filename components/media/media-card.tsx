'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { motion, useReducedMotion } from 'framer-motion'
import { Bookmark, Loader2, Star, PlayCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { HoverPreview } from '@/components/media/hover-preview'
import type { NormalizedMedia } from '@/lib/media'
import { fetchTrailerKey } from '@/lib/trailer-cache'
import { useAddToWatchlist, useRemoveFromWatchlist, useWatchlist } from '@/hooks/use-watchlist'

interface MediaCardProps {
  media: NormalizedMedia
  size?: 'sm' | 'md' | 'lg'
  priority?: boolean
  className?: string
}

const SIZES = {
  sm: '(max-width: 640px) 33vw, 140px',
  md: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 200px',
  lg: '(max-width: 640px) 60vw, (max-width: 1024px) 30vw, 260px',
}

export function MediaCard({ media, size = 'md', priority, className = '' }: MediaCardProps) {
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const { status } = useSession()
  const { data: watchlist } = useWatchlist()
  const addMutation = useAddToWatchlist()
  const removeMutation = useRemoveFromWatchlist()
  const [trailerOpen, setTrailerOpen] = useState(false)
  const [trailerKey, setTrailerKey] = useState<string | null>(null)
  const [trailerLoading, setTrailerLoading] = useState(false)

  const href = media.mediaType === 'movie' ? `/movies/${media.id}` : `/tv/${media.id}`
  const isInWatchlist = watchlist?.some((item) => item.id === media.id && item.mediaType === media.mediaType) ?? false
  const watchlistPending = addMutation.isPending || removeMutation.isPending

  const handleNavigate = () => router.push(href)

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (status !== 'authenticated' || watchlistPending) return
    if (isInWatchlist) {
      removeMutation.mutate({ id: media.id, mediaType: media.mediaType })
    } else {
      addMutation.mutate({ id: media.id, mediaType: media.mediaType })
    }
  }

  const handleOpenTrailer = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setTrailerOpen(true)
    setTrailerLoading(true)
    const key = await fetchTrailerKey(media.mediaType, media.id)
    setTrailerKey(key)
    setTrailerLoading(false)
  }

  return (
    <>
      <motion.div
        role="link"
        tabIndex={0}
        onClick={handleNavigate}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleNavigate()
        }}
        whileHover={reducedMotion ? undefined : { y: -6 }}
        whileTap={reducedMotion ? undefined : { scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 350, damping: 22 }}
        className={`group relative flex flex-col gap-2 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-flickmate-red rounded-lg ${className}`}
      >
        <div className="relative w-full aspect-[2/3] rounded-lg overflow-hidden border border-flickmate">
          <HoverPreview
            id={media.id}
            mediaType={media.mediaType}
            posterUrl={media.posterUrl}
            title={media.title}
            sizes={SIZES[size]}
            priority={priority}
          />

          <Badge className="absolute top-2 left-2 bg-black/70 border-none text-white backdrop-blur-sm">
            {media.mediaType === 'movie' ? 'Movie' : 'TV'}
          </Badge>

          {media.voteAverage > 0 && (
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/70 backdrop-blur-sm rounded-md px-1.5 py-0.5 text-xs font-medium text-flickmate-gold">
              <Star className="w-3 h-3 fill-flickmate-gold text-flickmate-gold" />
              {media.voteAverage.toFixed(1)}
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-2 opacity-0 group-hover:opacity-100 md:transition-opacity md:duration-200 max-md:opacity-100">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-full bg-black/70 hover:bg-flickmate-red text-white btn-touch"
              onClick={handleOpenTrailer}
              aria-label={`Play trailer for ${media.title}`}
            >
              <PlayCircle className="w-4 h-4" />
            </Button>

            {status === 'authenticated' && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                disabled={watchlistPending}
                className={`h-8 w-8 rounded-full bg-black/70 hover:bg-flickmate-red text-white btn-touch ${
                  isInWatchlist ? 'text-flickmate-red' : ''
                }`}
                onClick={handleToggleWatchlist}
                aria-label={isInWatchlist ? `Remove ${media.title} from watchlist` : `Add ${media.title} to watchlist`}
              >
                {watchlistPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Bookmark className={`w-4 h-4 ${isInWatchlist ? 'fill-current' : ''}`} />
                )}
              </Button>
            )}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-flickmate truncate">{media.title}</p>
          <p className="text-xs text-flickmate-muted">{media.year || 'TBA'}</p>
        </div>
      </motion.div>

      <Dialog open={trailerOpen} onOpenChange={setTrailerOpen}>
        <DialogContent className="max-w-3xl bg-flickmate-elevated border-flickmate p-0 overflow-hidden">
          <DialogTitle className="sr-only">{media.title} trailer</DialogTitle>
          <div className="aspect-video w-full bg-black flex items-center justify-center">
            {trailerLoading ? (
              <Loader2 className="w-8 h-8 text-flickmate-muted animate-spin" />
            ) : trailerKey ? (
              <iframe
                src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1`}
                title={`${media.title} trailer`}
                className="w-full h-full"
                allow="autoplay; encrypted-media; fullscreen"
                allowFullScreen
              />
            ) : (
              <p className="text-flickmate-muted text-sm px-6 text-center">
                No trailer is available for {media.title} yet.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
