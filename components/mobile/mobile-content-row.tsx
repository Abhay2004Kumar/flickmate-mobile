'use client'

import Link from 'next/link'
import { MobileMovieCard } from '@/components/mobile/mobile-movie-card'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import type { NormalizedMedia } from '@/lib/media'

interface MobileContentRowProps {
  title: string
  items: NormalizedMedia[]
  loading?: boolean
  viewAllHref?: string
}

export function MobileContentRow({ title, items, loading, viewAllHref }: MobileContentRowProps) {
  if (!loading && items.length === 0) return null

  return (
    <section aria-label={title}>
      <div className="flex items-center justify-between mb-3 px-4">
        <h2 className="text-base font-bold text-flickmate">{title}</h2>
        {viewAllHref && (
          <Link href={viewAllHref} className="text-xs text-flickmate-secondary">
            View all
          </Link>
        )}
      </div>

      <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory px-4 pb-1">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shrink-0 snap-start w-[38vw] max-w-[150px]">
                <MediaCardSkeleton />
              </div>
            ))
          : items.map((item, i) => (
              <div key={`${item.mediaType}-${item.id}`} className="shrink-0 snap-start w-[38vw] max-w-[150px]">
                <MobileMovieCard media={item} priority={i < 4} />
              </div>
            ))}
      </div>
    </section>
  )
}
