'use client'

import { useQuery } from '@tanstack/react-query'
import { normalizeTrendingItem, type NormalizedMedia, type TrendingApiItem } from '@/lib/media'

export function useTrending(type: 'all' | 'movie' | 'tv' = 'all', time: 'day' | 'week' = 'week') {
  return useQuery({
    queryKey: ['trending', type, time],
    queryFn: async (): Promise<NormalizedMedia[]> => {
      const res = await fetch(`/api/trending?type=${type}&time=${time}`)
      const json = await res.json()
      if (!json.success) throw new Error(json.error || 'Failed to load trending content')
      const results = (json.data?.results || []) as TrendingApiItem[]
      return results
        .map(normalizeTrendingItem)
        .filter((item): item is NormalizedMedia => item !== null)
    },
  })
}
