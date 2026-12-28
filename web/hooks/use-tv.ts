'use client'

import { useQuery } from '@tanstack/react-query'
import { normalizeTvListItem, type NormalizedMedia, type TvListApiItem } from '@/lib/media'

export type TvCategory = 'popular' | 'airing_today' | 'on_the_air' | 'top_rated'

interface TvResult {
  items: NormalizedMedia[]
  page: number
  totalPages: number
  totalResults: number
}

export function useTv(category: TvCategory, page: number = 1) {
  return useQuery({
    queryKey: ['tv', category, page],
    queryFn: async (): Promise<TvResult> => {
      const res = await fetch(`/api/tv?category=${category}&page=${page}`)
      const json = await res.json()
      if (!json.success) throw new Error(json.error || 'Failed to load TV shows')
      const tvShows = (json.data?.tvShows || []) as TvListApiItem[]
      return {
        items: tvShows.map(normalizeTvListItem),
        page: json.data?.page || page,
        totalPages: json.data?.totalPages || 1,
        totalResults: json.data?.totalResults || 0,
      }
    },
  })
}
