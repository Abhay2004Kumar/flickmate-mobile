import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import type { NormalizedMedia } from '../web/lib/media'
export type { Feature } from '../web/lib/catalog'
export type Title = NormalizedMedia & { reason?: string }
export type Page = { items: Title[]; pages: number }
const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/^(https?:\/\/)\s+/i, '$1')
export const api = (
  configured || (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000')
).replace(/\/+$/, '')

function validBaseUrl(value: string) {
  try {
    const url = new URL(value)
    return (
      /^https?:\/\//i.test(value) &&
      !/\s/.test(value) &&
      !!url.hostname &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    )
  } catch {
    return false
  }
}
const validApi = validBaseUrl(api)

export function useApi<T>(path: string | null, body?: string) {
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify([path, body, attempt])
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>()
  useEffect(() => {
    if (!path || !validApi) return
    const abort = new AbortController()
    let active = true
    const timer = setTimeout(() => abort.abort(), 35000)
    async function load() {
      let connected = false
      try {
        const res = await fetch(api + path, {
          signal: abort.signal,
          ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }),
        })
        connected = true
        const json = await res.json()
        if (!res.ok) throw new Error(json.error || 'Service unavailable')
        if (active) setResult({ key, data: json })
      } catch (e) {
        if (active)
          setResult({
            key,
            error: abort.signal.aborted
              ? 'FlickMate took too long to respond. Please retry.'
              : !connected
                ? __DEV__
                  ? 'Cannot reach ' + api + '. Check the API server and Wi-Fi connection.'
                  : 'Could not connect to FlickMate. Check your connection and try again.'
                : e instanceof Error && !(e instanceof SyntaxError)
                  ? e.message
                  : 'Unexpected response from FlickMate. Please retry.',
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
    error:
      path && !validApi
        ? __DEV__
          ? 'Invalid EXPO_PUBLIC_API_URL. Use a full HTTP or HTTPS address without spaces.'
          : 'Invalid server address.'
        : result?.key === key
          ? result.error
          : undefined,
    retry: () => setAttempt((i) => i + 1),
  }
}
