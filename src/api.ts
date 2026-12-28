import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import type { NormalizedMedia } from '../web/lib/media'
export type { Feature } from '../web/lib/catalog'
export type Title = NormalizedMedia & { reason?: string }
export type Page = { items: Title[]; pages: number }
export const api = (
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000')
).replace(/\/+$/, '')

export function useApi<T>(path: string | null, body?: string) {
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify([path, body, attempt])
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>()
  useEffect(() => {
    if (!path) return
    const abort = new AbortController()
    let active = true
    const timer = setTimeout(() => abort.abort(), 35000)
    async function load() {
      try {
        const res = await fetch(api + path, {
          signal: abort.signal,
          ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }),
        })
        const json = await res.json()
        if (!res.ok) throw new Error(json.error || 'Service unavailable')
        if (active) setResult({ key, data: json })
      } catch (e) {
        if (active)
          setResult({
            key,
            error:
              e instanceof Error && !abort.signal.aborted && !(e instanceof TypeError)
                ? e.message
                : 'Could not connect to FlickMate. Check your connection and try again.',
          })
      } finally {
        clearTimeout(timer)
      }
    }
    void load()
    return () => {
      active = false
      clearTimeout(timer)
      abort.abort()
    }
  }, [key, path, body])
  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    retry: () => setAttempt((i) => i + 1),
  }
}
