import { readResponse } from './http'
import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import type { NormalizedMedia } from './models/media'
export type { Feature } from './models/catalog'
export type Title = NormalizedMedia & { reason?: string }
export type Page = { items: Title[]; pages: number }
const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/^(https?:\/\/)\s+/i, '$1')
function localApi() {
  const host = Constants.expoConfig?.hostUri?.split(':')[0]
  // A physical Android device using adb reverse reaches the API on its own loopback.
  if (Platform.OS === 'android' && Device.isDevice && (!host || host === '127.0.0.1' || host === 'localhost'))
    return 'http://127.0.0.1:4100'
  // Expo Go on a physical device needs Metro's LAN address. Never send credentials to a tunnel host.
  if (host && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)[\d.]+$/.test(host))
    return 'http://' + host + ':4100'
  return Platform.OS === 'android' ? 'http://10.0.2.2:4100' : 'http://localhost:4100'
}

export const api = (configured || (__DEV__ ? localApi() : '')).replace(/\/+$/, '')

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
export const validApi = validBaseUrl(api) && (__DEV__ || api.startsWith('https://'))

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
          headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
          ...(body && { method: 'POST', body }),
        })
        connected = true
        const json = await readResponse(res)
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
