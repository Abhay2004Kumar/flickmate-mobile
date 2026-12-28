'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useSession } from 'next-auth/react'
import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  Play,
  ArrowRight,
  Info,
  Bookmark,
  Film,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'
import { Verdict, PosterVerdict } from './verdict'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useWatchlist, useAddToWatchlist, useRemoveFromWatchlist } from '@/hooks/use-watchlist'
import type { NormalizedMedia } from '@/lib/media'
import { duration, genresFor, keyFor, linkFor, shelves, type Feature } from '@/lib/catalog'
import { useMarket } from '@/hooks/use-market'
import { useFeature, useShelf } from '@/hooks/use-catalog'

export function Retry({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="actions subtitle py-6">
      Unable to load this right now.{' '}
      <button className="act" onClick={retry}>
        Retry
      </button>
    </div>
  )
}
export function Save({ item, compact = false }: { item: NormalizedMedia; compact?: boolean }) {
  const { data } = useSession(),
    list = useWatchlist(),
    add = useAddToWatchlist(),
    remove = useRemoveFromWatchlist()
  const saved = list.data?.some((m) => keyFor(m) === keyFor(item))
  const label = saved ? 'Remove from watchlist' : 'Add to watchlist'
  const style = compact ? 'circle save' : 'act'
  const Icon = saved ? Check : compact ? Plus : Bookmark
  const content = (
    <>
      <Icon />
      {!compact && (saved ? 'In Watchlist' : 'Watchlist')}
    </>
  )
  if (!data)
    return (
      <Link
        prefetch={false}
        className={style}
        title={label}
        aria-label={label}
        href={'/auth/signup?callbackUrl=' + encodeURIComponent(linkFor(item))}
      >
        {content}
      </Link>
    )
  return (
    <button
      className={style}
      title={label}
      aria-label={label}
      disabled={list.isLoading || add.isPending || remove.isPending}
      onClick={() =>
        (saved ? remove : add).mutate(item, {
          onError: (e) => toast.error(e.message),
          onSuccess: () => toast.success(saved ? 'Removed from watchlist' : 'Added to watchlist'),
        })
      }
    >
      {content}
    </button>
  )
}
export function Trailer({ item }: { item: Feature }) {
  const heading = useRef<HTMLHeadingElement>(null)
  if (!item.trailer) return null
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="act hot">
          <Play fill="currentColor" size={18} />
          Watch Trailer
        </button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-5xl p-3"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          // Keep Escape in the dialog until the viewer enters the video player.
          event.preventDefault()
          heading.current?.focus()
        }}
      >
        <DialogTitle ref={heading} tabIndex={-1} className="pr-10 outline-none">
          {item.title} · Trailer
        </DialogTitle>
        <iframe
          className="w-full aspect-video"
          src={'https://www.youtube-nocookie.com/embed/' + item.trailer + '?autoplay=1'}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          title={item.title + ' trailer'}
        />
        <a
          className="subtitle text-sm"
          target="_blank"
          rel="noopener noreferrer"
          href={'https://www.youtube.com/watch?v=' + item.trailer}
        >
          Open on YouTube ↗
        </a>
      </DialogContent>
    </Dialog>
  )
}
export function Poster({ item, showVerdict = true }: { item: NormalizedMedia; showVerdict?: boolean }) {
  return (
    <article className="poster">
      <Link href={linkFor(item)} prefetch={false}>
        <div className="cover">
          {item.posterUrl ? (
            <Image
              src={item.posterUrl.replace('/w300/', '/w500/')}
              fill
              sizes="(max-width:600px) 40vw, (max-width:1000px) 25vw, 16vw"
              alt={item.title}
            />
          ) : (
            <Film size={38} />
          )}
          {showVerdict && <PosterVerdict mediaKey={keyFor(item)} />}
          <div className="caption">
            <strong>{item.title}</strong>
            <div>{genresFor(item).slice(0, 2).join(' · ')}</div>
          </div>
        </div>
        <h3>{item.title}</h3>
        <p className="text-sm text-zinc-400">
          {[item.year, item.mediaType === 'tv' ? 'TV Show' : 'Movie'].filter(Boolean).join(' · ')}
        </p>
      </Link>
      <Save compact item={item} />
    </article>
  )
}
export function Grid({ items }: { items: NormalizedMedia[] }) {
  return items.length ? (
    <div className="poster-grid">
      {items.map((m) => (
        <Poster item={m} key={keyFor(m)} />
      ))}
    </div>
  ) : (
    <p className="subtitle">No titles to show yet.</p>
  )
}
export function Rail({
  title,
  items,
  href,
  children,
  loading,
  retry,
}: {
  title: string
  items?: NormalizedMedia[]
  href?: string
  children?: React.ReactNode
  loading?: boolean
  retry?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  function scroll(sign: number) {
    const el = ref.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const delta = el.clientWidth - 60
    const left =
      sign > 0 && el.scrollLeft >= max - 1
        ? 0
        : sign < 0 && el.scrollLeft < 1
          ? max
          : el.scrollLeft + sign * delta
    el.scrollTo({
      left,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <section className="rail" aria-label={title}>
      <div className="rail-head">
        <h2 className="section-title">
          {title === shelves.week && <TrendingUp size={26} color="var(--crimson)" strokeWidth={2.6} />}
          {title}
        </h2>
        {children}
        <div className="rail-options">
          {href && (
            <Link href={href}>
              View all <ArrowRight size={16} />
            </Link>
          )}
          {!!items && items.length > 6 && (
            <>
              <button aria-label={'Previous ' + title} onClick={() => scroll(-1)}>
                <ChevronLeft />
              </button>
              <button aria-label={'Next ' + title} onClick={() => scroll(1)}>
                <ChevronRight />
              </button>
            </>
          )}
        </div>
      </div>
      {retry ? (
        <Retry retry={retry} />
      ) : (
        <div ref={ref} className="track scrollbar-hide">
          {loading ? (
            Array.from({ length: 7 }, (_, i) => <div key={i} className="cover animate-pulse" />)
          ) : items?.length ? (
            items.map((m) => <Poster key={keyFor(m)} item={m} />)
          ) : (
            <p className="subtitle">No titles available yet.</p>
          )}
        </div>
      )}
    </section>
  )
}
export function Shelf({ name }: { name: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, set] = useState(name === 'week' || name === 'india'),
    [filter, choose] = useState('')
  useEffect(() => {
    const ob = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          set(true)
          ob.disconnect()
        }
      },
      { rootMargin: '500px' },
    )
    if (ref.current) ob.observe(ref.current)
    return () => ob.disconnect()
  }, [])
  const q = useShelf(name, 1, filter, visible)
  return (
    <div ref={ref}>
      <Rail
        title={shelves[name]}
        items={q.data?.items}
        loading={q.isPending}
        retry={q.isError ? () => q.refetch() : undefined}
        href={name === 'anime' ? '/anime' : '/browse/' + name + (filter ? '?type=' + filter : '')}
      >
        {name === 'week' && (
          <div className="switcher">
            {['', 'movie', 'tv'].map((v, i) => (
              <button key={v} aria-pressed={filter === v} onClick={() => choose(v)}>
                {['All', 'Movies', 'TV Shows'][i]}
              </button>
            ))}
          </div>
        )}
      </Rail>
    </div>
  )
}
export function Facts({ item }: { item: Feature }) {
  return (
    <div className="facts">
      {[
        item.year,
        item.seasons ? item.seasons + ' season' + (item.seasons === 1 ? '' : 's') : duration(item.runtime),
      ]
        .filter(Boolean)
        .map((x) => (
          <span key={x}>{x}</span>
        ))}
      {item.certificate && <small>{item.certificate}</small>}
      <span>{item.genres.slice(0, 3).join(' · ')}</span>
    </div>
  )
}
export function Spotlight() {
  const q = useShelf('week')
  const [index, set] = useState(0)
  const featured = Number(process.env.NEXT_PUBLIC_FEATURED_MOVIE_ID) || 693134
  const others = (q.data?.items || [])
    .filter((m) => m.backdropUrl && m.overview && m.id !== featured)
    .slice(0, 4)
  const selected = others[index - 1]
  const { region } = useMarket()
  const result = useFeature(selected?.id || featured, selected?.mediaType || 'movie', region)
  const item = result.data,
    count = others.length + 1
  useEffect(() => {
    if (result.isError && index === 0 && count > 1) set(1)
  }, [result.isError, index, count])
  return (
    <section className="spotlight" aria-label="Featured titles">
      {item ? (
        <div className="feature" key={keyFor(item)}>
          {item.backdropUrl && (
            <Image className="scene" src={item.backdropUrl} alt="" priority fill sizes="100vw" />
          )}
          <div className="copy">
            <div className="kicker">
              <i />
              FlickMate Spotlight
            </div>
            <h1>
              {item.logo && index === 0 ? (
                <Image
                  priority
                  width={455}
                  height={98}
                  src={'https://image.tmdb.org/t/p/original' + item.logo}
                  alt={item.title}
                />
              ) : (
                item.title
              )}
            </h1>
            <Facts item={item} />
            <p className="synopsis">{item.overview.split(/(?<=\.)\s/)[0]}</p>
            <div className="actions">
              <Trailer item={item} />
              <Link href={linkFor(item)} className="act">
                <Info />
                More Info
              </Link>
              <Save compact item={item} />
            </div>
            <div className="stream">
              <Verdict compact mediaKey={keyFor(item)} />
              {item.providers.length > 0 && (
                <>
                  Streaming on{' '}
                  {item.providers.slice(0, 3).map((p) => (
                    <Link key={p.provider_id} href={linkFor(item) + '#stream'}>
                      <Image
                        width={26}
                        height={26}
                        alt=""
                        src={'https://image.tmdb.org/t/p/w92' + p.logo_path}
                      />
                      {p.provider_name}
                    </Link>
                  ))}
                </>
              )}
              <span className="tagline">{item.tagline}</span>
            </div>
          </div>
        </div>
      ) : result.isError ? (
        <Retry retry={() => result.refetch()} />
      ) : (
        <div className="h-full bg-muted animate-pulse" />
      )}
      {count > 1 && (
        <div className="slides">
          <button
            className="circle"
            aria-label="Previous feature"
            onClick={() => set((index + count - 1) % count)}
          >
            <ChevronLeft />
          </button>
          <div>
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                aria-current={index === i}
                aria-label={'Feature ' + (i + 1)}
                onClick={() => set(i)}
              />
            ))}
          </div>
          <button className="circle" aria-label="Next feature" onClick={() => set((index + 1) % count)}>
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  )
}
