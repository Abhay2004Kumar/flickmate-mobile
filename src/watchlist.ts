import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useRef, useState } from 'react'
import { keyFor } from '../web/lib/catalog'
import type { Title } from './api'
const storageKey = 'flickmate.watchlist.v1'

export function useWatchlist() {
  const [items, setItems] = useState<Title[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [attempt, reset] = useState(0)
  const busy = useRef(false)
  useEffect(() => {
    let active = true
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        const stored: Title[] = JSON.parse(raw || '[]')
        if (!Array.isArray(stored)) throw Error()
        if (active) {
          setItems(stored)
          setReady(true)
          setError('')
        }
      })
      .catch(() => {
        if (active) setError('Could not load your watchlist.')
      })
    return () => {
      active = false
    }
  }, [attempt])
  async function toggle(m: Title) {
    if (!ready || busy.current) return
    busy.current = true
    const match = (item: Title) => keyFor(item) === keyFor(m)
    const next = items.some(match) ? items.filter((item) => !match(item)) : [m, ...items]
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(next))
      setItems(next)
      setError('')
    } catch {
      setError('Could not save your changes on this device.')
    } finally {
      busy.current = false
    }
  }
  return { items, ready, error, toggle, retry: () => reset((i) => i + 1) }
}
