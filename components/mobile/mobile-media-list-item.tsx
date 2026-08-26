'use client'

import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Heart, Star, Trash2 } from 'lucide-react'
import type { NormalizedMedia } from '@/lib/media'

interface MobileMediaListItemProps {
  media: NormalizedMedia
  watched?: boolean
  onToggleWatched?: () => void
  onRemove?: () => void
  removePending?: boolean
}

export function MobileMediaListItem({ media, watched, onToggleWatched, onRemove, removePending }: MobileMediaListItemProps) {
  const router = useRouter()
  const href = media.mediaType === 'movie' ? `/movies/${media.id}` : `/tv/${media.id}`

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(href)}
      onKeyDown={(e) => e.key === 'Enter' && router.push(href)}
      className="flex gap-3 py-3 cursor-pointer active:bg-flickmate-tertiary/50 transition-colors rounded-lg -mx-2 px-2"
    >
      <div className="relative w-16 h-24 shrink-0 rounded-md overflow-hidden bg-flickmate-tertiary">
        {media.posterUrl ? (
          <Image src={media.posterUrl} alt={media.title} fill sizes="64px" className="object-cover" />
        ) : null}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <p className="text-sm font-semibold text-flickmate truncate">{media.title}</p>
        <p className="text-xs text-flickmate-muted mt-0.5">
          {media.mediaType === 'tv' ? 'TV Show' : 'Movie'} &bull; {media.year || 'TBA'}
        </p>
        {media.voteAverage > 0 && (
          <div className="flex items-center gap-1 text-flickmate-gold text-xs mt-1">
            <Star className="w-3 h-3 fill-flickmate-gold" />
            {media.voteAverage.toFixed(1)}
          </div>
        )}
      </div>

      {(onToggleWatched || onRemove) && (
        <div className="flex flex-col items-center justify-center gap-1 shrink-0">
          {onToggleWatched && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onToggleWatched()
              }}
              aria-label={watched ? 'Mark as not watched' : 'Mark as watched'}
              className="flex items-center justify-center w-10 h-10 text-flickmate-secondary"
            >
              <Heart className={`w-5 h-5 ${watched ? 'fill-flickmate-red text-flickmate-red' : ''}`} />
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onRemove()
              }}
              disabled={removePending}
              aria-label={`Remove ${media.title}`}
              className="flex items-center justify-center w-10 h-10 text-flickmate-secondary"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
