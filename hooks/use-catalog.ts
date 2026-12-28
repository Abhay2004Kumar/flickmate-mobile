'use client'
import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { request, type Feature } from '@/lib/catalog'
import type { MediaType, NormalizedMedia } from '@/lib/media'
export function useResource<T>(path: string, enabled = true) {
  const { data } = useSession()
  const scope = /^\/api\/(catalog|search)\?/.test(path) ? 'catalog' : data?.user.id || 'guest'
  return useQuery({
    queryKey: [path, scope],
    queryFn: () => request<T>(path),
    enabled,
    staleTime: 300000,
    retry: false,
  })
}
export function useFeature(id: number, type: MediaType, region = 'IN') {
  return useResource<Feature>(
    '/api/catalog?name=title&type=' + type + '&id=' + id + '&region=' + region,
    !!id,
  )
}
export function useShelf(name: string, page = 1, type = '', enabled = true) {
  return useResource<{ items: NormalizedMedia[]; pages: number }>(
    '/api/catalog?name=' + name + '&page=' + page + (type ? '&type=' + type : ''),
    enabled,
  )
}
