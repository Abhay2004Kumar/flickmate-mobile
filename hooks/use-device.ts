'use client'

import { useSyncExternalStore } from 'react'

const BREAKPOINT = 768

export type Device = 'mobile' | 'desktop'

let mql: MediaQueryList | null = null

function getMql(): MediaQueryList {
  if (!mql) mql = window.matchMedia(`(max-width: ${BREAKPOINT - 1}px)`)
  return mql
}

function subscribe(listener: () => void): () => void {
  const list = getMql()
  list.addEventListener('change', listener)
  return () => list.removeEventListener('change', listener)
}

function getSnapshot(): Device {
  return getMql().matches ? 'mobile' : 'desktop'
}

function getServerSnapshot(): undefined {
  return undefined
}

// Undefined only during SSR/hydration (window is unknowable server-side).
// Every subsequent client mount resolves synchronously with no flash, and
// live window resizes across the breakpoint are reflected immediately.
export function useDevice(): Device | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
