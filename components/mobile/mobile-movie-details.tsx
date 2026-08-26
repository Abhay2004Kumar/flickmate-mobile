'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession, signIn } from 'next-auth/react'
import Image from 'next/image'
import {
  ArrowLeft,
  Bookmark,
  Check,
  Eye,
  Film,
  Loader2,
  PlayCircle,
  Share2,
  Star,
} from 'lucide-react'
import { useAddToWatchlist, useRemoveFromWatchlist, useWatchlist } from '@/hooks/use-watchlist'
import { useIsWatched } from '@/hooks/use-watched-store'
import { useTrailerDialog } from '@/hooks/use-trailer-dialog'
import { MobileTrailerDialog } from '@/components/mobile/mobile-trailer-dialog'
import { MobileShareSheet } from '@/components/mobile/mobile-share-sheet'
import { RouteSkeleton } from '@/components/route-skeleton'
import { getImageUrl } from '@/lib/tmdb'
import { Reviews } from '@/components/reviews'

interface MovieDetails {
  id: number
  title: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date: string | null
  runtime: number
  vote_average: number
  genres: Array<{ id: number; name: string }>
  credits?: {
    cast: Array<{ id: number; name: string; character: string; profile_path?: string }>
    crew: Array<{ id: number; name: string; job: string }>
  }
}

function formatRuntime(minutes: number) {
  if (!minutes) return null
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours}h ${mins}m`
}

export function MobileMovieDetails() {
  const { id } = useParams()
  const router = useRouter()
  const { status } = useSession()

  const [movie, setMovie] = useState<MovieDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  const movieId = Number(id)
  const { data: watchlist } = useWatchlist()
  const addMutation = useAddToWatchlist()
  const removeMutation = useRemoveFromWatchlist()
  const [watched, setWatchedLocal] = useIsWatched('movie', movieId)
  const trailer = useTrailerDialog('movie', movieId)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    fetch(`/api/movies/${id}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setMovie(json.data)
      })
      .catch((err) => console.error('Failed to fetch movie details:', err))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <RouteSkeleton />

  if (!movie) {
    return (
      <div className="min-h-screen bg-flickmate flex items-center justify-center px-6 text-center">
        <div>
          <Film className="w-12 h-12 text-flickmate-red mx-auto mb-4" />
          <h1 className="text-lg font-bold text-flickmate mb-2">Movie Not Found</h1>
          <button onClick={() => router.back()} className="text-flickmate-red text-sm">
            Go Back
          </button>
        </div>
      </div>
    )
  }

  const isInWatchlist = watchlist?.some((item) => item.id === movie.id && item.mediaType === 'movie') ?? false
  const watchlistPending = addMutation.isPending || removeMutation.isPending
  const director = movie.credits?.crew.find((p) => p.job === 'Director')
  const mainCast = movie.credits?.cast.slice(0, 8) ?? []
  const runtime = formatRuntime(movie.runtime)
  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : null

  const metaParts = [
    year,
    movie.genres?.[0]?.name,
    runtime,
  ].filter(Boolean)

  const handleWatchlistToggle = () => {
    if (status !== 'authenticated') {
      router.push('/auth/signup')
      return
    }
    if (watchlistPending) return
    if (isInWatchlist) removeMutation.mutate({ id: movie.id, mediaType: 'movie' })
    else addMutation.mutate({ id: movie.id, mediaType: 'movie' })
  }

  const handleWatchedToggle = async () => {
    if (status !== 'authenticated') {
      router.push('/auth/signup')
      return
    }
    const next = !watched
    setWatchedLocal(next)
    try {
      await fetch(`/api/watchlist/${movie.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ watched: next }),
      })
    } catch {
      // Backend stub, local store is the real source of truth.
    }
  }

  return (
    <div className="min-h-screen bg-flickmate">
      {/* Backdrop */}
      <div className="relative w-full aspect-[3/4]">
        {movie.backdrop_path || movie.poster_path ? (
          <Image
            src={getImageUrl(movie.backdrop_path || movie.poster_path || '', 'backdrop', 'large')}
            alt={movie.title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/40 to-[#0a0a0c]/10" />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 pt-[calc(1rem+env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex items-center justify-center w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label="Share"
            className="flex items-center justify-center w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm text-white"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="px-4 -mt-10 relative z-10">
        <h1 className="text-2xl font-bold text-flickmate mb-1.5">{movie.title}</h1>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-flickmate-secondary mb-3">
          {movie.vote_average > 0 && (
            <span className="flex items-center gap-1 text-flickmate-gold font-medium">
              <Star className="w-3.5 h-3.5 fill-flickmate-gold" />
              {movie.vote_average.toFixed(1)}
            </span>
          )}
          {metaParts.map((part, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 || movie.vote_average > 0 ? <span className="text-flickmate-muted">&bull;</span> : null}
              {part}
            </span>
          ))}
        </div>

        {movie.genres && movie.genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {movie.genres.slice(0, 4).map((genre) => (
              <span key={genre.id} className="text-xs px-2.5 py-1 rounded-full bg-flickmate-tertiary text-flickmate-secondary border border-flickmate">
                {genre.name}
              </span>
            ))}
          </div>
        )}

        <div className="mb-5">
          <p className={`text-sm text-flickmate-secondary leading-relaxed ${expanded ? '' : 'line-clamp-3'}`}>
            {movie.overview}
          </p>
          {movie.overview && movie.overview.length > 140 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-xs font-medium text-flickmate-red mt-1"
            >
              {expanded ? 'Read Less' : 'Read More'}
            </button>
          )}
        </div>

        {/* Primary actions */}
        <div className="space-y-2.5 mb-6">
          <button
            type="button"
            onClick={trailer.openTrailer}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-flickmate-red text-white font-semibold"
          >
            <PlayCircle className="w-5 h-5" />
            Watch Trailer
          </button>

          {status === 'authenticated' ? (
            <button
              type="button"
              onClick={handleWatchlistToggle}
              disabled={watchlistPending}
              className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold border ${
                isInWatchlist
                  ? 'bg-flickmate-red/15 border-flickmate-red text-flickmate-red'
                  : 'bg-flickmate-tertiary border-flickmate text-flickmate'
              }`}
            >
              {watchlistPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Bookmark className={`w-5 h-5 ${isInWatchlist ? 'fill-flickmate-red' : ''}`} />
              )}
              {isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signIn('google', { callbackUrl: typeof window !== 'undefined' ? window.location.href : undefined })}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-flickmate-tertiary border border-flickmate text-flickmate font-semibold"
            >
              Sign in to save to Watchlist
            </button>
          )}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-3 gap-2 mb-8 text-center">
          <button type="button" onClick={handleWatchlistToggle} disabled={watchlistPending} className="flex flex-col items-center gap-1.5 py-2">
            <div className="flex items-center justify-center w-11 h-11 rounded-full bg-flickmate-tertiary">
              <Bookmark className={`w-5 h-5 ${isInWatchlist ? 'fill-flickmate-red text-flickmate-red' : 'text-flickmate-secondary'}`} />
            </div>
            <span className="text-[11px] text-flickmate-muted">Watchlist</span>
          </button>
          <button type="button" onClick={handleWatchedToggle} className="flex flex-col items-center gap-1.5 py-2">
            <div className="flex items-center justify-center w-11 h-11 rounded-full bg-flickmate-tertiary">
              {watched ? <Check className="w-5 h-5 text-green-400" /> : <Eye className="w-5 h-5 text-flickmate-secondary" />}
            </div>
            <span className="text-[11px] text-flickmate-muted">Watched</span>
          </button>
          <button type="button" onClick={() => setShareOpen(true)} className="flex flex-col items-center gap-1.5 py-2">
            <div className="flex items-center justify-center w-11 h-11 rounded-full bg-flickmate-tertiary">
              <Share2 className="w-5 h-5 text-flickmate-secondary" />
            </div>
            <span className="text-[11px] text-flickmate-muted">Share</span>
          </button>
        </div>

        {/* Cast & Director */}
        {(director || mainCast.length > 0) && (
          <div className="mb-8">
            <h2 className="text-base font-bold text-flickmate mb-3">Cast &amp; Crew</h2>
            {director && (
              <p className="text-sm text-flickmate-secondary mb-3">
                <span className="text-flickmate-muted">Director: </span>
                {director.name}
              </p>
            )}
            {mainCast.length > 0 && (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1 -mx-4 px-4">
                {mainCast.map((actor) => (
                  <div key={actor.id} className="shrink-0 w-16 text-center">
                    <div className="relative w-16 h-16 rounded-full overflow-hidden bg-flickmate-tertiary mb-1.5">
                      {actor.profile_path ? (
                        <Image src={getImageUrl(actor.profile_path, 'profile', 'medium')} alt={actor.name} fill sizes="64px" className="object-cover" />
                      ) : null}
                    </div>
                    <p className="text-xs text-flickmate truncate">{actor.name}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reviews & Ratings */}
        <div className="mb-8">
          <Reviews movieId={String(movie.id)} contentType="movie" contentTitle={movie.title} />
        </div>
      </div>

      <MobileTrailerDialog
        open={trailer.open}
        onOpenChange={trailer.setOpen}
        loading={trailer.loading}
        trailerKey={trailer.trailerKey}
        title={movie.title}
      />
      <MobileShareSheet open={shareOpen} onOpenChange={setShareOpen} shareTitle={movie.title} shareText={movie.overview} />
    </div>
  )
}
