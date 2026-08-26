// Module-level memoization for hover-preview trailer keys, plus a tiny
// pub/sub singleton capping concurrently-playing hover previews to one.
// Deliberately outside React state/react-query: this is pure "fetch once,
// remember forever" memoization with no need for invalidation or staleness.

import type { MediaType } from '@/lib/media'

const trailerKeyCache = new Map<string, string | null>()

export function cacheKeyFor(mediaType: MediaType, id: number): string {
  return `${mediaType}:${id}`
}

export function hasCachedTrailerKey(mediaType: MediaType, id: number): boolean {
  return trailerKeyCache.has(cacheKeyFor(mediaType, id))
}

export function getCachedTrailerKey(mediaType: MediaType, id: number): string | null | undefined {
  return trailerKeyCache.get(cacheKeyFor(mediaType, id))
}

export function setCachedTrailerKey(mediaType: MediaType, id: number, key: string | null): void {
  trailerKeyCache.set(cacheKeyFor(mediaType, id), key)
}

type ActivePreviewListener = (activeId: string | null) => void

let activePreviewId: string | null = null
const activePreviewListeners = new Set<ActivePreviewListener>()

export function requestActivePreview(id: string): void {
  activePreviewId = id
  activePreviewListeners.forEach((listener) => listener(activePreviewId))
}

export function releaseActivePreview(id: string): void {
  if (activePreviewId === id) {
    activePreviewId = null
    activePreviewListeners.forEach((listener) => listener(activePreviewId))
  }
}

export function subscribeActivePreview(listener: ActivePreviewListener): () => void {
  activePreviewListeners.add(listener)
  return () => activePreviewListeners.delete(listener)
}

export function getActivePreview(): string | null {
  return activePreviewId
}

interface VideoResult {
  key: string
  type: string
  site: string
}

// Matches the trailer-selection contract already used on the movie/tv detail
// pages: prefer a Trailer, fall back to a Teaser, YouTube only.
export function pickTrailerKey(videos: { results?: VideoResult[] } | undefined | null): string | null {
  const results = videos?.results || []
  const trailer = results.find((v) => v.type === 'Trailer' && v.site === 'YouTube')
  if (trailer) return trailer.key
  const teaser = results.find((v) => v.type === 'Teaser' && v.site === 'YouTube')
  return teaser?.key ?? null
}

// Fetches (and caches) the trailer key for a given item via the existing
// detail API routes. Reused by both the hover-preview hook and the
// tap-to-open mobile trailer dialog so they share one cache/contract.
export async function fetchTrailerKey(
  mediaType: MediaType,
  id: number,
  signal?: AbortSignal
): Promise<string | null> {
  const cached = getCachedTrailerKey(mediaType, id)
  if (cached !== undefined) return cached

  const endpoint = mediaType === 'movie' ? `/api/movies/${id}` : `/api/tv/${id}`
  const res = await fetch(endpoint, { signal })
  const json = await res.json()
  const key = json?.success ? pickTrailerKey(json.data?.videos) : null
  setCachedTrailerKey(mediaType, id, key)
  return key
}
