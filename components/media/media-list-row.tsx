'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Film, Heart, Play, Star, Trash2, Tv } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { NormalizedMedia } from '@/lib/media'

interface MediaListRowProps {
  media: NormalizedMedia
  watched?: boolean
  onToggleWatched?: () => void
  onRemove?: () => void
  removePending?: boolean
}

export function MediaListRow({ media, watched, onToggleWatched, onRemove, removePending }: MediaListRowProps) {
  const href = media.mediaType === 'movie' ? `/movies/${media.id}` : `/tv/${media.id}`

  return (
    <div className="flex gap-4 p-3 sm:p-4 rounded-lg border border-flickmate bg-flickmate-secondary/60">
      <div className="w-16 sm:w-20 h-24 sm:h-28 shrink-0 relative rounded overflow-hidden bg-flickmate-tertiary">
        {media.posterUrl ? (
          <Image src={media.posterUrl} alt={media.title} fill sizes="80px" className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {media.mediaType === 'tv' ? (
              <Tv className="w-6 h-6 text-flickmate-muted" />
            ) : (
              <Film className="w-6 h-6 text-flickmate-muted" />
            )}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-flickmate truncate">{media.title}</h3>
            <p className="text-xs sm:text-sm text-flickmate-muted">
              {media.mediaType === 'tv' ? 'TV Show' : 'Movie'} &bull; {media.year || 'TBA'}
            </p>
          </div>
          {watched && (
            <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full bg-green-600/20 text-green-400">
              Watched
            </span>
          )}
        </div>

        <p className="hidden sm:block text-sm text-flickmate-secondary line-clamp-2 mt-2">{media.overview}</p>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1 text-flickmate-gold text-sm">
            <Star className="w-4 h-4 fill-flickmate-gold" />
            {media.voteAverage.toFixed(1)}
          </div>

          <div className="flex gap-1.5">
            <Button asChild size="sm" variant="outline" className="border-flickmate text-flickmate-secondary hover:text-flickmate btn-touch">
              <Link href={href}>
                <Play className="w-4 h-4 sm:mr-1" />
                <span className="hidden sm:inline">View</span>
              </Link>
            </Button>
            {onToggleWatched && (
              <Button
                size="sm"
                variant="outline"
                onClick={onToggleWatched}
                className="border-flickmate text-flickmate-secondary hover:text-flickmate btn-touch"
                aria-label={watched ? 'Mark as not watched' : 'Mark as watched'}
              >
                <Heart className={`w-4 h-4 ${watched ? 'fill-current text-flickmate-red' : ''}`} />
              </Button>
            )}
            {onRemove && (
              <Button
                size="sm"
                variant="outline"
                onClick={onRemove}
                disabled={removePending}
                className="border-flickmate text-flickmate-secondary hover:text-flickmate-red hover:border-flickmate-red btn-touch"
                aria-label={`Remove ${media.title} from watchlist`}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
