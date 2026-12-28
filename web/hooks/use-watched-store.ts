'use client'

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { MediaType } from '@/lib/media'

// The backend's per-item `watched` flag is a stub (always false, PUT never
// persists — see app/api/watchlist/[id]/route.ts). To make "mark as watched"
// and "Continue Watching" actually work across reloads without touching the
// backend, watched state is tracked locally per-browser in localStorage.

const STORAGE_KEY = 'flickmate:watched'

function readStore(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set()
  } catch {
    return new Set()
  }
}

function writeStore(ids: Set<string>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)))
  } catch {
    // Storage unavailable (private browsing, quota, etc.) — degrade to in-memory only.
  }
}

const listeners = new Set<() => void>()
let cache: Set<string> | null = null

function getSnapshot(): Set<string> {
  if (!cache) cache = readStore()
  return cache
}

function getServerSnapshot(): Set<string> {
  return EMPTY
}

const EMPTY = new Set<string>()

function emitChange() {
  cache = readStore()
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) emitChange()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function keyFor(mediaType: MediaType, id: number) {
  return `${mediaType}:${id}`
}

export function isWatched(mediaType: MediaType, id: number): boolean {
  return readStore().has(keyFor(mediaType, id))
}

export function setWatched(mediaType: MediaType, id: number, watched: boolean) {
  const store = readStore()
  const key = keyFor(mediaType, id)
  if (watched) store.add(key)
  else store.delete(key)
  writeStore(store)
  emitChange()
}

// Subscribes to the whole watched-id set so components re-render when any
// item's watched state changes (e.g. toggled on another page/tab).
export function useWatchedIds(): Set<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function useIsWatched(mediaType: MediaType, id: number): [boolean, (watched: boolean) => void] {
  const ids = useWatchedIds()
  const watched = ids.has(keyFor(mediaType, id))
  const setter = useCallback((next: boolean) => setWatched(mediaType, id, next), [mediaType, id])
  return [watched, setter]
}

// Avoids a hydration mismatch: server render always sees an empty set, so
// consumers that need the real value on first paint should gate on `ready`.
export function useHydratedWatchedIds(): { ids: Set<string>; ready: boolean } {
  const ids = useWatchedIds()
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return { ids, ready }
}
