'use client'

import Image from 'next/image'
import { PlayCircle, Loader2 } from 'lucide-react'
import type { MediaType } from '@/lib/media'
import { useTrailerPreview } from '@/hooks/use-trailer-preview'

interface HoverPreviewProps {
  id: number
  mediaType: MediaType
  posterUrl: string | null
  title: string
  sizes: string
  priority?: boolean
}

// Renders the poster area of a MediaCard: static poster by default, and once
// the viewer has hovered with intent (~400ms) and a trailer key was resolved,
// swaps in a muted/looped YouTube embed cropped to fill the poster frame.
export function HoverPreview({ id, mediaType, posterUrl, title, sizes, priority }: HoverPreviewProps) {
  const { state, trailerKey, isPlaying, onMouseEnter, onMouseLeave } = useTrailerPreview(id, mediaType)

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-flickmate-tertiary"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {posterUrl ? (
        <Image
          src={posterUrl}
          alt={title}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-cover transition-transform duration-500 ${
            isPlaying ? 'scale-105' : 'group-hover:scale-105'
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-flickmate-muted text-sm px-4 text-center">
          {title}
        </div>
      )}

      {isPlaying && trailerKey && (
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          <iframe
            key={trailerKey}
            src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=1&loop=1&playlist=${trailerKey}&controls=0&modestbranding=1&rel=0&playsinline=1`}
            title=""
            className="absolute top-1/2 left-1/2 w-[150%] h-[150%] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            allow="autoplay; encrypted-media"
            tabIndex={-1}
          />
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

      {state === 'loading' && (
        <div className="absolute bottom-2 right-2 bg-black/70 rounded-full p-1.5">
          <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
        </div>
      )}

      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 md:transition-opacity md:duration-200 max-md:opacity-70">
          <PlayCircle className="w-12 h-12 text-white/90 drop-shadow-lg" />
        </div>
      )}
    </div>
  )
}
