import { getImageUrl } from '@/lib/tmdb'

export type MediaType = 'movie' | 'tv'

export interface NormalizedMedia {
  id: number
  mediaType: MediaType
  title: string
  overview: string
  posterPath: string | null
  backdropPath: string | null
  posterUrl: string | null
  backdropUrl: string | null
  releaseDate: string | null
  year: number | null
  voteAverage: number
  genreIds: number[]
}

function yearFromDate(date: string | null | undefined): number | null {
  if (!date) return null
  const year = new Date(date).getFullYear()
  return Number.isNaN(year) ? null : year
}

function buildPosterUrl(existing: string | null | undefined, path: string | null | undefined): string | null {
  if (existing) return existing
  return path ? getImageUrl(path, 'poster', 'medium') : null
}

function buildBackdropUrl(existing: string | null | undefined, path: string | null | undefined): string | null {
  if (existing) return existing
  return path ? getImageUrl(path, 'backdrop', 'large') : null
}

// Shape returned by GET /api/trending for movie/tv items (persons excluded upstream)
export interface TrendingApiItem {
  id: number
  media_type: string
  title?: string
  name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  release_date?: string
  first_air_date?: string
  vote_average?: number
  genre_ids?: number[]
}

export function normalizeTrendingItem(item: TrendingApiItem): NormalizedMedia | null {
  if (item.media_type !== 'movie' && item.media_type !== 'tv') return null
  const releaseDate = item.release_date || item.first_air_date || null
  return {
    id: item.id,
    mediaType: item.media_type,
    title: item.title || item.name || 'Untitled',
    overview: item.overview || '',
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    posterUrl: buildPosterUrl(null, item.poster_path),
    backdropUrl: buildBackdropUrl(null, item.backdrop_path),
    releaseDate,
    year: yearFromDate(releaseDate),
    voteAverage: item.vote_average || 0,
    genreIds: item.genre_ids || [],
  }
}

// Shape returned by GET /api/movies (data.movies[])
export interface MovieListApiItem {
  tmdbId: number
  title: string
  overview: string
  releaseDate: string | Date | null
  posterPath: string | null
  backdropPath: string | null
  posterUrl: string | null
  backdropUrl: string | null
  genreIds: number[]
  averageRating: number
}

export function normalizeMovieListItem(item: MovieListApiItem): NormalizedMedia {
  const releaseDate = item.releaseDate ? new Date(item.releaseDate).toISOString() : null
  return {
    id: item.tmdbId,
    mediaType: 'movie',
    title: item.title || 'Untitled',
    overview: item.overview || '',
    posterPath: item.posterPath,
    backdropPath: item.backdropPath,
    posterUrl: buildPosterUrl(item.posterUrl, item.posterPath),
    backdropUrl: buildBackdropUrl(item.backdropUrl, item.backdropPath),
    releaseDate,
    year: yearFromDate(releaseDate),
    voteAverage: item.averageRating || 0,
    genreIds: item.genreIds || [],
  }
}

// Shape returned by GET /api/tv (data.tvShows[])
export interface TvListApiItem {
  tmdbId: number
  name: string
  overview: string
  firstAirDate: string | Date | null
  posterPath: string | null
  backdropPath: string | null
  posterUrl: string | null
  backdropUrl: string | null
  genreIds: number[]
  averageRating: number
}

export function normalizeTvListItem(item: TvListApiItem): NormalizedMedia {
  const releaseDate = item.firstAirDate ? new Date(item.firstAirDate).toISOString() : null
  return {
    id: item.tmdbId,
    mediaType: 'tv',
    title: item.name || 'Untitled',
    overview: item.overview || '',
    posterPath: item.posterPath,
    backdropPath: item.backdropPath,
    posterUrl: buildPosterUrl(item.posterUrl, item.posterPath),
    backdropUrl: buildBackdropUrl(item.backdropUrl, item.backdropPath),
    releaseDate,
    year: yearFromDate(releaseDate),
    voteAverage: item.averageRating || 0,
    genreIds: item.genreIds || [],
  }
}

// Shape returned by GET /api/search (data.results[])
export interface SearchApiItem {
  id: number
  media_type: string
  title?: string
  name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  posterUrl?: string | null
  backdropUrl?: string | null
  release_date?: string
  first_air_date?: string
  vote_average?: number
  genre_ids?: number[]
}

export function normalizeSearchItem(item: SearchApiItem): NormalizedMedia | null {
  if (item.media_type !== 'movie' && item.media_type !== 'tv') return null
  const releaseDate = item.release_date || item.first_air_date || null
  return {
    id: item.id,
    mediaType: item.media_type,
    title: item.title || item.name || 'Untitled',
    overview: item.overview || '',
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    posterUrl: buildPosterUrl(item.posterUrl, item.poster_path),
    backdropUrl: buildBackdropUrl(item.backdropUrl, item.backdrop_path),
    releaseDate,
    year: yearFromDate(releaseDate),
    voteAverage: item.vote_average || 0,
    genreIds: item.genre_ids || [],
  }
}

// Shape returned by GET /api/watchlist (data[])
export interface WatchlistApiItem {
  state?:string
  id: number
  title: string
  name?: string
  poster_path: string | null
  backdrop_path: string | null
  overview: string
  media_type: 'movie' | 'tv'
  release_date?: string
  first_air_date?: string
  vote_average: number
  genre_ids: number[]
  addedAt: string
}

export function normalizeWatchlistItem(item: WatchlistApiItem): NormalizedMedia {
  const releaseDate = item.release_date || item.first_air_date || null
  return {
    id: item.id,
    mediaType: item.media_type,
    title: item.title || item.name || 'Untitled',
    overview: item.overview || '',
    posterPath: item.poster_path,
    backdropPath: item.backdrop_path,
    posterUrl: buildPosterUrl(null, item.poster_path),
    backdropUrl: buildBackdropUrl(null, item.backdrop_path),
    releaseDate,
    year: yearFromDate(releaseDate),
    voteAverage: item.vote_average || 0,
    genreIds: item.genre_ids || [],
  }
}
