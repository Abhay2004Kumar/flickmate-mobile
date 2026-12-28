'use client'
import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { Rail, Shelf } from './cinema'
import { useResource } from '@/hooks/use-catalog'
import type { NormalizedMedia } from '@/lib/media'
import Link from 'next/link'
import { CalendarDays, Tv } from 'lucide-react'
export function Personal() {
  const { data } = useSession(),
    [genres, set] = useState('')
  useEffect(() => {
    try {
      const ids: number[] = JSON.parse(sessionStorage.fmDiscovery || '[]')
      set([...new Set(ids)].map((n) => 'genre=' + Number(n)).join('&'))
    } catch {}
  }, [])
  const q = useResource<{ picks: NormalizedMedia[]; related: NormalizedMedia[]; seed?: string }>(
    '/api/personal' + (genres ? '?' + genres : ''),
    !!data || !!genres,
  )
  return (
    <>
      <div className="actions mb-9">
        <Link className="act" href="/streaming">
          <Tv />
          Streaming services
        </Link>
        <Link className="act" href="/upcoming">
          <CalendarDays />
          Release calendar
        </Link>
      </div>
      {!!q.data?.related.length && (
        <Rail title={'Because You Watched ' + q.data.seed} items={q.data.related} />
      )}
      {q.data?.picks.length ? (
        <Rail title="FlickMate Recommends" items={q.data.picks} />
      ) : (
        <Shelf name="picks" />
      )}
    </>
  )
}
