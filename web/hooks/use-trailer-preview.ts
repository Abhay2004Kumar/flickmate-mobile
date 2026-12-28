'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { MediaType } from '@/lib/media'
import {
  cacheKeyFor,
  fetchTrailerKey,
  getActivePreview,
  getCachedTrailerKey,
  releaseActivePreview,
  requestActivePreview,
  subscribeActivePreview,
} from '@/lib/trailer-cache'
import { useCanHover } from '@/hooks/use-media-query'

const HOVER_INTENT_DELAY_MS = 400

export type TrailerPreviewState = 'idle' | 'loading' | 'playing' | 'no-trailer'

export function useTrailerPreview(id: number, mediaType: MediaType) {
  const key = cacheKeyFor(mediaType, id)
  const canHover = useCanHover()
  const [state, setState] = useState<TrailerPreviewState>('idle')
  const [trailerKey, setTrailerKey] = useState<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const abortRef = useRef<AbortController | undefined>(undefined)

  const activeId = useSyncExternalStore(subscribeActivePreview, getActivePreview, () => null)

  const clearPending = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = undefined
    }
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = undefined
    }
  }, [])

  const onMouseEnter = useCallback(() => {
    if (!canHover) return

    const cached = getCachedTrailerKey(mediaType, id)
    if (cached === null) {
      setState('no-trailer')
      return
    }

    timerRef.current = setTimeout(async () => {
      requestActivePreview(key)

      if (cached) {
        setTrailerKey(cached)
        setState('playing')
        return
      }

      setState('loading')
      abortRef.current = new AbortController()
      try {
        const foundKey = await fetchTrailerKey(mediaType, id, abortRef.current.signal)
        if (foundKey) {
          setTrailerKey(foundKey)
          setState('playing')
        } else {
          setState('no-trailer')
        }
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          setState('no-trailer')
        }
      }
    }, HOVER_INTENT_DELAY_MS)
  }, [canHover, id, key, mediaType])

  const onMouseLeave = useCallback(() => {
    clearPending()
    releaseActivePreview(key)
    setState('idle')
  }, [clearPending, key])

  useEffect(() => {
    return () => {
      clearPending()
      releaseActivePreview(key)
    }
  }, [clearPending, key])

  const isPlaying = state === 'playing' && activeId === key

  return { state, trailerKey, isPlaying, canHover, onMouseEnter, onMouseLeave }
}
