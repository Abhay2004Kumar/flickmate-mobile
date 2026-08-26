'use client'

import { useQuery } from '@tanstack/react-query'
import { normalizeMovieListItem, type MovieListApiItem, type NormalizedMedia } from '@/lib/media'

export type MovieCategory = 'popular' | 'now_playing' | 'top_rated' | 'upcoming'

interface MoviesResult {
  items: NormalizedMedia[]
  page: number
  totalPages: number
  totalResults: number
}

export function useMovies(category: MovieCategory, page: number = 1) {
  return useQuery({
    queryKey: ['movies', category, page],
    queryFn: async (): Promise<MoviesResult> => {
      const res = await fetch(`/api/movies?category=${category}&page=${page}`)
      const json = await res.json()
      if (!json.success) throw new Error(json.error || 'Failed to load movies')
      const movies = (json.data?.movies || []) as MovieListApiItem[]
      return {
        items: movies.map(normalizeMovieListItem),
        page: json.data?.page || page,
        totalPages: json.data?.totalPages || 1,
        totalResults: json.data?.totalResults || 0,
      }
    },
  })
}
