'use client'
import { useSession } from 'next-auth/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, BellRing, CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Dialog, DialogTrigger, DialogContent, DialogTitle } from './ui/dialog'
import { keyFor, linkFor, request, territories, type Feature } from '@/lib/catalog'
import type { NormalizedMedia } from '@/lib/media'
import { useResource } from '@/hooks/use-catalog'
import { useState } from 'react'
import { Poster, Retry } from './cinema'
import { useMarket } from '@/hooks/use-market'
type Reminder = { mediaKey: string; kind: string; region: string; title: string; due: string }
const labels: Record<string, string> = {
  theatre: 'In theatres',
  ott: 'Upcoming OTT',
  digital: 'Digital releases',
  tv: 'TV premieres',
  premiere: 'Premiere',
}
function useReminders() {
  const { data } = useSession()
  return useResource<Reminder[]>('/api/reminders', !!data)
}
function ReminderButton({ mediaKey, kind, region }: { mediaKey: string; kind: string; region: string }) {
  const { data } = useSession(),
    q = useReminders(),
    client = useQueryClient()
  const saved = q.data?.some((r) => r.mediaKey === mediaKey && r.kind === kind && r.region === region)
  const mutation = useMutation({
    mutationFn: () => request('/api/reminders', { key: mediaKey, kind, region, remove: !!saved }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['/api/reminders'] })
      toast.success(saved ? 'Reminder removed' : 'Following this release')
    },
    onError: (e) => toast.error(e.message),
  })
  if (!data)
    return (
      <Link className="text-sm text-rose-300" href="/auth/signup?callbackUrl=/upcoming">
        Sign in to follow
      </Link>
    )
  return (
    <button
      className="chip px-3!"
      disabled={mutation.isPending || q.isLoading}
      onClick={() => mutation.mutate()}
    >
      {saved ? <BellRing size={15} /> : <Bell size={15} />}
      {saved ? 'Following' : 'Remind me'}
    </button>
  )
}
export function ReleaseDetails({ item }: { item: Feature }) {
  const today = new Date().toISOString().slice(0, 10)
  const dates = [
    ['digital', item.digitalDate],
    ['theatre', item.theatricalDate],
    [item.mediaType === 'tv' ? 'tv' : 'premiere', item.releaseDate],
  ].filter(([, date], i, all) => date && date >= today && all.findIndex((d) => d[1] === date) === i)
  return dates.length ? (
    <section className="stacks">
      {dates.map(([kind, date]) => (
        <div className="actions" key={kind}>
          <CalendarDays size={18} />
          {labels[kind!]} · {date}
          <ReminderButton mediaKey={keyFor(item)} kind={kind!} region={item.region} />
        </div>
      ))}
    </section>
  ) : null
}
export function Notifications() {
  const { data } = useSession(),
    q = useReminders(),
    [open, set] = useState(false)
  const today = new Date().toISOString().slice(0, 10)
  const { settings } = useMarket()
  const due = settings?.alerts === false ? [] : q.data?.filter((r) => r.due.slice(0, 10) <= today)
  return (
    <Dialog open={open} onOpenChange={set}>
      <DialogTrigger className="relative" aria-label="Notifications">
        <Bell size={21} />
        {!!due?.length && <span className="absolute top-0 right-0 w-2 h-2 bg-primary rounded-full" />}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto">
        <DialogTitle>Release notifications</DialogTitle>
        {!data ? (
          <Link href="/auth/signup?callbackUrl=/upcoming" onClick={() => set(false)}>
            Sign in to follow upcoming releases →
          </Link>
        ) : q.isError ? (
          <Retry retry={() => q.refetch()} />
        ) : q.isLoading ? (
          'Loading…'
        ) : !q.data?.length ? (
          <p className="subtitle">Follow a release to get an alert here on its scheduled date.</p>
        ) : (
          q.data.map((r) => {
            const [type, id] = r.mediaKey.split(':')
            return (
              <div className="actions justify-between border-b pb-3" key={r.mediaKey + r.kind + r.region}>
                <Link
                  href={linkFor({ mediaType: type === 'movie' ? 'movie' : 'tv', id: +id })}
                  onClick={() => set(false)}
                >
                  <strong>{r.title}</strong>
                  <p className="subtitle text-sm">
                    {r.due.slice(0, 10) <= today ? 'Release date reached · ' : ''}
                    {labels[r.kind] || 'Streaming'} · {r.region} · {r.due.slice(0, 10)}
                  </p>
                </Link>
                <ReminderButton {...r} />
              </div>
            )
          })
        )}
        <Link className="act" href="/upcoming" onClick={() => set(false)}>
          Release calendar
        </Link>
      </DialogContent>
    </Dialog>
  )
}
export function Calendar({ initial = 'theatre' }: { initial?: string }) {
  const [mode, set] = useState(initial),
    [month, pick] = useState(''),
    [page, go] = useState(1)
  const { region, changeRegion } = useMarket()
  const q = useResource<{
    items: (NormalizedMedia & { scheduleId?: string; provider?: string })[]
    pages: number
  }>('/api/streaming?mode=' + mode + '&market=' + region + '&page=' + page + (month ? '&month=' + month : ''))
  return (
    <section className="frame stacks">
      <p className="kicker">
        <CalendarDays />
        Release calendar
      </p>
      <h1>Upcoming releases</h1>
      <div className="actions">
        {['theatre', 'ott', 'digital', 'tv'].map((m) => (
          <button
            className="chip"
            key={m}
            aria-pressed={m === mode}
            onClick={() => {
              set(m)
              go(1)
            }}
          >
            {labels[m]}
          </button>
        ))}
        <input
          type="month"
          aria-label="Month"
          className="field max-w-52"
          value={month}
          onChange={(e) => {
            pick(e.target.value)
            go(1)
          }}
        />
        {mode !== 'tv' && (
          <select
            aria-label="Region"
            className="field max-w-48"
            value={region}
            onChange={(e) => {
              changeRegion(e.target.value)
              go(1)
            }}
          >
            {Object.entries(territories).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="subtitle">
        {month ? 'Selected month' : 'Next 120 days'} ·{' '}
        {mode === 'ott'
          ? 'Confirmed subscription releases for this region.'
          : mode === 'tv'
            ? 'Original premiere dates worldwide.'
            : mode === 'digital'
              ? 'Includes digital rental and purchase dates. Subscription availability may differ.'
              : 'Regional theatrical dates from TMDB.'}
      </p>
      {q.isError ? (
        <Retry retry={() => q.refetch()} />
      ) : q.isLoading ? (
        <div className="h-72 animate-pulse bg-card" />
      ) : (
        <div className="poster-grid">
          {q.data?.items.map((m) => (
            <div key={m.scheduleId || keyFor(m)}>
              <p className="text-rose-300 mb-3 text-sm font-semibold">
                {m.releaseDate} {m.provider}
              </p>
              <Poster item={m} />
              <div className="mt-3">
                {m.releaseDate! >= new Date().toISOString().slice(0, 10) && (
                  <ReminderButton
                    mediaKey={keyFor(m)}
                    region={region}
                    kind={m.scheduleId ? 'ott-' + m.scheduleId : mode}
                  />
                )}
              </div>
            </div>
          ))}
          {!q.data?.items.length && <p>No confirmed dates for this selection.</p>}
        </div>
      )}
      <div className="actions">
        <button className="act" disabled={page === 1} onClick={() => go(page - 1)}>
          Previous
        </button>
        {page}
        <button
          className="act"
          disabled={page >= (q.data?.pages || 1)}
          onClick={() => {
            go(page + 1)
            scrollTo(0, 0)
          }}
        >
          Next
        </button>
      </div>
    </section>
  )
}
