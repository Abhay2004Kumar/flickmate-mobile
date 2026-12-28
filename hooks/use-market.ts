'use client'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { useResource } from './use-catalog'
import { useEffect, useState } from 'react'
import { request } from '@/lib/catalog'
import { toast } from 'sonner'
type Settings = { region: string; subscriptions: number[]; genres: string[]; alerts?: boolean }
export function useMarket() {
  const { data, status } = useSession(),
    client = useQueryClient()
  const q = useResource<Settings>('/api/streaming?mode=settings', !!data)
  const [market, select] = useState('')
  useEffect(() => {
    try {
      if (status === 'unauthenticated' && sessionStorage.fmRegion) select(sessionStorage.fmRegion)
    } catch {}
  }, [status])
  const region = market || q.data?.region || 'IN'
  function changeRegion(value: string) {
    select(value)
    try {
      if (!data) sessionStorage.fmRegion = value
    } catch {}
  }
  async function save(subscriptions: number[], genres?: string[]) {
    try {
      await request('/api/streaming', { market: region, subscriptions, genres })
      await client.invalidateQueries({ queryKey: ['/api/streaming?mode=settings'] })
      client.invalidateQueries({ queryKey: ['/api/personal'] })
      toast.success('Preferences saved')
    } catch {
      toast.error('Unable to save preferences')
    }
  }
  return { region, changeRegion, save, settings: q.data }
}
