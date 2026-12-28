'use client'

import { useEffect, useState } from 'react'

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const mediaQueryList = window.matchMedia(query)
    setMatches(mediaQueryList.matches)

    const listener = (event: MediaQueryListEvent) => setMatches(event.matches)
    mediaQueryList.addEventListener('change', listener)
    return () => mediaQueryList.removeEventListener('change', listener)
  }, [query])

  return matches
}

// True when the device has a real hover-capable, precise pointer (mouse/trackpad),
// not just a wide viewport — a touch-capable device at desktop width should not
// trigger hover-only interactions like the trailer preview.
export function useCanHover(): boolean {
  return useMediaQuery('(hover: hover) and (pointer: fine)')
}
