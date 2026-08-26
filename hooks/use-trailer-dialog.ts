'use client'

import { useState } from 'react'
import type { MediaType } from '@/lib/media'
import { fetchTrailerKey } from '@/lib/trailer-cache'

// Shared tap-to-open trailer state for mobile screens. Unlike desktop's
// hover-preview, mobile never autoplays — a trailer only ever starts loading
// in direct response to the user tapping a "Play Trailer" affordance.
export function useTrailerDialog(mediaType: MediaType, id: number) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [trailerKey, setTrailerKey] = useState<string | null>(null)

  const openTrailer = async () => {
    setOpen(true)
    setLoading(true)
    const key = await fetchTrailerKey(mediaType, id)
    setTrailerKey(key)
    setLoading(false)
  }

  return { open, setOpen, loading, trailerKey, openTrailer }
}
