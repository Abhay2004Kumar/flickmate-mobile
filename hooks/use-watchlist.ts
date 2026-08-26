'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { normalizeWatchlistItem, type NormalizedMedia, type WatchlistApiItem } from '@/lib/media'

const WATCHLIST_QUERY_KEY = ['watchlist']

export interface WatchlistMedia extends NormalizedMedia {
  addedAt: string
}

export function useWatchlist() {
  const { status } = useSession()

  return useQuery({
    queryKey: WATCHLIST_QUERY_KEY,
    queryFn: async (): Promise<WatchlistMedia[]> => {
      const res = await fetch('/api/watchlist')
      const json = await res.json()
      if (!json.success) throw new Error(json.error || 'Failed to load watchlist')
      const items = (json.data || []) as WatchlistApiItem[]
      return items.map((item) => ({ ...normalizeWatchlistItem(item), addedAt: item.addedAt }))
    },
    enabled: status === 'authenticated',
  })
}

export function useAddToWatchlist() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, mediaType }: { id: number; mediaType: 'movie' | 'tv' }) => {
      const body = mediaType === 'movie' ? { movieId: id } : { tvShowId: id }
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to add to watchlist')
      }
      return json
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WATCHLIST_QUERY_KEY })
    },
  })
}

export function useRemoveFromWatchlist() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, mediaType }: { id: number; mediaType: 'movie' | 'tv' }) => {
      const param = mediaType === 'movie' ? `movieId=${id}` : `tvShowId=${id}`
      const res = await fetch(`/api/watchlist?${param}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to remove from watchlist')
      }
      return json
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WATCHLIST_QUERY_KEY })
    },
  })
}
