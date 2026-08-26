'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Image from 'next/image'
import Link from 'next/link'
import { Info, Loader2, PlayCircle, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from '@/components/ui/carousel'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { MotionPress } from '@/components/ui/motion-press'
import type { NormalizedMedia } from '@/lib/media'
import { fetchTrailerKey } from '@/lib/trailer-cache'

const AUTOPLAY_INTERVAL_MS = 7000

export function HeroCarousel({ items }: { items: NormalizedMedia[] }) {
  const reducedMotion = useReducedMotion()
  const [api, setApi] = useState<CarouselApi>()
  const [selected, setSelected] = useState(0)
  const [paused, setPaused] = useState(false)
  const [trailerOpen, setTrailerOpen] = useState(false)
  const [trailerKey, setTrailerKey] = useState<string | null>(null)
  const [trailerLoading, setTrailerLoading] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

  useEffect(() => {
    if (!api) return
    const onSelect = () => setSelected(api.selectedScrollSnap())
    api.on('select', onSelect)
    return () => {
      api.off('select', onSelect)
    }
  }, [api])

  useEffect(() => {
    if (!api || paused || items.length <= 1) return
    intervalRef.current = setInterval(() => api.scrollNext(), AUTOPLAY_INTERVAL_MS)
    return () => clearInterval(intervalRef.current)
  }, [api, paused, items.length])

  if (items.length === 0) return null

  const current = items[selected] || items[0]

  const handleWatchTrailer = async () => {
    setTrailerOpen(true)
    setTrailerLoading(true)
    const key = await fetchTrailerKey(current.mediaType, current.id)
    setTrailerKey(key)
    setTrailerLoading(false)
  }

  return (
    <>
      <div
        className="relative"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <Carousel opts={{ loop: true }} setApi={setApi} className="rounded-xl overflow-hidden">
          <CarouselContent className="-ml-0">
            {items.map((item) => (
              <CarouselItem key={`${item.mediaType}-${item.id}`} className="pl-0">
                <div className="relative w-full aspect-[3/4] sm:aspect-[16/9] lg:aspect-[16/6] bg-flickmate-tertiary">
                  {item.backdropUrl ? (
                    <Image
                      src={item.backdropUrl}
                      alt={item.title}
                      fill
                      priority
                      sizes="100vw"
                      className="object-cover"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/40 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0c]/80 via-transparent to-transparent" />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-8 lg:p-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${current.mediaType}-${current.id}`}
              className="max-w-xl"
              initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
              animate={reducedMotion ? undefined : { opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {current.voteAverage > 0 && (
                <div className="flex items-center gap-1.5 text-flickmate-gold text-sm font-medium mb-2">
                  <Star className="w-4 h-4 fill-flickmate-gold" />
                  {current.voteAverage.toFixed(1)}
                  {current.year && <span className="text-flickmate-muted ml-2">{current.year}</span>}
                </div>
              )}
              <h1 className="text-hero text-flickmate mb-3 line-clamp-2">{current.title}</h1>
              <p className="hidden sm:block text-flickmate-secondary text-sm lg:text-base line-clamp-2 mb-5">
                {current.overview}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <MotionPress className="shrink-0">
                  <Button onClick={handleWatchTrailer} size="sm" className="btn-flickmate-primary gap-2 sm:h-10 sm:px-6 sm:text-base">
                    <PlayCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span className="whitespace-nowrap">Play Trailer</span>
                  </Button>
                </MotionPress>
                <MotionPress className="shrink-0">
                  <Button
                    asChild
                    size="sm"
                    variant="secondary"
                    className="gap-2 bg-flickmate-secondary/80 border-flickmate sm:h-10 sm:px-6 sm:text-base"
                  >
                    <Link href={current.mediaType === 'movie' ? `/movies/${current.id}` : `/tv/${current.id}`}>
                      <Info className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                      <span className="whitespace-nowrap">More Info</span>
                    </Link>
                  </Button>
                </MotionPress>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {items.length > 1 && (
          <div className="absolute bottom-3 right-4 sm:right-8 flex items-center">
            {items.map((item, i) => (
              // Each button keeps a full touch-friendly tap target (the global
              // mobile min 44x44px button rule applies here on purpose), but
              // the visible dot itself is a small inner span so the tap target
              // doesn't visually balloon into a 44px circle over the CTAs.
              <button
                key={`${item.mediaType}-${item.id}`}
                onClick={() => api?.scrollTo(i)}
                aria-label={`Show ${item.title}`}
                aria-current={i === selected}
                className="p-2 flex items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    i === selected ? 'w-6 bg-flickmate-red' : 'w-1.5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog open={trailerOpen} onOpenChange={setTrailerOpen}>
        <DialogContent className="max-w-3xl bg-flickmate-elevated border-flickmate p-0 overflow-hidden">
          <DialogTitle className="sr-only">{current.title} trailer</DialogTitle>
          <div className="aspect-video w-full bg-black flex items-center justify-center">
            {trailerLoading ? (
              <Loader2 className="w-8 h-8 text-flickmate-muted animate-spin" />
            ) : trailerKey ? (
              <iframe
                src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1`}
                title={`${current.title} trailer`}
                className="w-full h-full"
                allow="autoplay; encrypted-media; fullscreen"
                allowFullScreen
              />
            ) : (
              <p className="text-flickmate-muted text-sm px-6 text-center">
                No trailer is available for {current.title} yet.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
