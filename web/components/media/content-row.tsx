'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MediaCard } from '@/components/media/media-card'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import type { NormalizedMedia } from '@/lib/media'

interface ContentRowProps {
  title: string
  items: NormalizedMedia[]
  loading?: boolean
  viewAllHref?: string
  cardSize?: 'sm' | 'md' | 'lg'
}

const CARD_WIDTH: Record<NonNullable<ContentRowProps['cardSize']>, string> = {
  sm: 'w-[120px] sm:w-[140px]',
  md: 'w-[150px] sm:w-[180px] lg:w-[200px]',
  lg: 'w-[180px] sm:w-[220px] lg:w-[260px]',
}

export function ContentRow({ title, items, loading, viewAllHref, cardSize = 'md' }: ContentRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    updateScrollState()
    const el = scrollerRef.current
    if (!el) return
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)
    return () => {
      el.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [items, updateScrollState])

  const scrollBy = (direction: 1 | -1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: 'smooth' })
  }

  if (!loading && items.length === 0) return null

  return (
    <section className="relative" aria-label={title}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-section-title text-flickmate">{title}</h2>
        {viewAllHref && (
          <Link href={viewAllHref} className="text-sm text-flickmate-secondary hover:text-flickmate-red transition-colors">
            View all
          </Link>
        )}
      </div>

      <div className="relative group/row">
        {canScrollLeft && (
          <Button
            variant="secondary"
            size="icon"
            onClick={() => scrollBy(-1)}
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-flickmate-elevated/90 border border-flickmate shadow-lg opacity-0 group-hover/row:opacity-100 transition-opacity"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
        )}

        <div
          ref={scrollerRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory pb-1"
        >
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className={`shrink-0 snap-start ${CARD_WIDTH[cardSize]}`}>
                  <MediaCardSkeleton />
                </div>
              ))
            : items.map((item, i) => (
                <div key={`${item.mediaType}-${item.id}`} className={`shrink-0 snap-start ${CARD_WIDTH[cardSize]}`}>
                  <MediaCard media={item} size={cardSize} priority={i < 4} />
                </div>
              ))}
        </div>

        {canScrollRight && (
          <Button
            variant="secondary"
            size="icon"
            onClick={() => scrollBy(1)}
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-flickmate-elevated/90 border border-flickmate shadow-lg opacity-0 group-hover/row:opacity-100 transition-opacity"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="w-5 h-5" />
          </Button>
        )}
      </div>
    </section>
  )
}
