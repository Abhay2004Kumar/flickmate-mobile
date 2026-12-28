'use client'

import { useQuery } from '@tanstack/react-query'
import { normalizeSearchItem, type NormalizedMedia, type SearchApiItem } from '@/lib/media'

export interface SearchPersonResult {
  id: number
  name: string
  profileUrl: string | null
  knownForDepartment?: string
}

interface SearchResult {
  items: NormalizedMedia[]
  people: SearchPersonResult[]
  page: number
  totalPages: number
  totalResults: number
}

export interface SearchParams {
  q: string
  type?: 'multi' | 'movie' | 'tv' | 'person'
  page?: number
  genre?: string
  yearMin?: string
  yearMax?: string
  ratingMin?: string
  ratingMax?: string
  sortBy?: string
}

export function useSearch(params: SearchParams) {
  const { q, type = 'multi', page = 1, genre, yearMin, yearMax, ratingMin, ratingMax, sortBy } = params

  return useQuery({
    queryKey: ['search', q, type, page, genre, yearMin, yearMax, ratingMin, ratingMax, sortBy],
    queryFn: async (): Promise<SearchResult> => {
      const searchParams = new URLSearchParams({ q, type, page: String(page) })
      if (genre) searchParams.set('genre', genre)
      if (yearMin) searchParams.set('year_min', yearMin)
      if (yearMax) searchParams.set('year_max', yearMax)
      if (ratingMin) searchParams.set('rating_min', ratingMin)
      if (ratingMax) searchParams.set('rating_max', ratingMax)
      if (sortBy) searchParams.set('sort_by', sortBy)

      const res = await fetch(`/api/search?${searchParams.toString()}`)
      const json = await res.json()
      if (!json.success) throw new Error(json.error || 'Search failed')

      const rawResults = (json.data?.results || []) as (SearchApiItem & {
        name?: string
        profileUrl?: string | null
        known_for_department?: string
      })[]

      const items = rawResults
        .map((item) => normalizeSearchItem(item))
        .filter((item): item is NormalizedMedia => item !== null)

      const people: SearchPersonResult[] = rawResults
        .filter((item) => item.media_type === 'person')
        .map((item) => ({
          id: item.id,
          name: item.name || 'Unknown',
          profileUrl: item.profileUrl ?? null,
          knownForDepartment: item.known_for_department,
        }))

      return {
        items,
        people,
        page: json.data?.page || page,
        totalPages: json.data?.total_pages || 1,
        totalResults: json.data?.total_results || 0,
      }
    },
    enabled: q.trim().length > 0,
  })
}
