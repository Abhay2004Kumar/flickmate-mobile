'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { Tv } from 'lucide-react'
import { useResource } from '@/hooks/use-catalog'
import { useMarket } from '@/hooks/use-market'
import { type Provider, territories } from '@/lib/catalog'
import type { NormalizedMedia } from '@/lib/media'
import { Rail, Retry } from '@/components/cinema'
function StreamShelf({
  name,
  region,
  selected,
  title,
}: {
  name: string
  region: string
  selected: number[]
  title: string
}) {
  const q = useResource<{ items: NormalizedMedia[] }>(
    '/api/streaming?market=' + region + '&mode=' + name + '&services=' + selected.join(','),
  )
  return (
    <Rail
      title={title}
      href={name === 'digital' ? '/upcoming?mode=digital' : undefined}
      items={q.data?.items}
      loading={q.isLoading}
      retry={q.isError ? () => q.refetch() : undefined}
    />
  )
}
export default function Streaming() {
  const { data } = useSession(),
    { region, settings, changeRegion, save } = useMarket()
  const q = useResource<Provider[]>('/api/catalog?name=providers&region=' + region)
  const [draft, set] = useState<number[] | null>(null),
    [more, toggle] = useState(false)
  const selected = draft ?? settings?.subscriptions ?? []
  return (
    <section className="frame stacks">
      <div>
        <p className="kicker">
          <Tv size={18} />
          Streaming
        </p>
        <h1>My streaming services</h1>
        <p className="subtitle">Select the services you use to filter the titles below.</p>
      </div>
      <div className="actions">
        <select
          className="field max-w-52"
          aria-label="Region"
          value={region}
          onChange={(e) => {
            changeRegion(e.target.value)
            set([])
          }}
        >
          {Object.entries(territories).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {data ? (
          <button className="act hot" onClick={() => save(selected)}>
            Save services
          </button>
        ) : (
          <Link className="chip" href="/auth/signup?callbackUrl=/streaming">
            Sign in to save
          </Link>
        )}
        <Link className="chip" href="/upcoming">
          Release calendar →
        </Link>
        <Link className="chip" href="/upcoming?mode=ott">
          Upcoming OTT →
        </Link>
      </div>
      {q.isError ? (
        <Retry retry={() => q.refetch()} />
      ) : (
        <div className="actions">
          {q.data?.slice(0, more ? undefined : 12).map((p) => {
            const id = p.provider_id,
              on = selected.includes(id)
            return (
              <button
                key={id}
                className="chip py-2! pl-2!"
                aria-pressed={on}
                onClick={() => set(on ? selected.filter((v) => v !== id) : [...selected, id])}
              >
                <Image
                  className="rounded-md"
                  alt=""
                  width={32}
                  height={32}
                  src={'https://image.tmdb.org/t/p/w92' + p.logo_path}
                />
                {p.provider_name}
              </button>
            )
          })}
          {!!q.data && q.data.length > 12 && (
            <button className="chip" onClick={() => toggle(!more)}>
              {more ? 'Show fewer' : 'All services'}
            </button>
          )}
        </div>
      )}
      <p className="subtitle text-sm">
        Availability via JustWatch · New this week includes films with a digital release in the past seven
        days and a current subscription listing. Future digital dates can include rentals and purchases.
      </p>
      <StreamShelf
        name="popular"
        region={region}
        selected={selected}
        title={selected.length ? 'Popular on My Platforms' : 'Popular on Streaming'}
      />
      <StreamShelf name="week" region={region} selected={selected} title="New This Week" />
      <StreamShelf name="shows" region={region} selected={selected} title="Streaming TV Shows" />
      <StreamShelf name="digital" region={region} selected={[]} title="Upcoming Digital Releases" />
    </section>
  )
}
