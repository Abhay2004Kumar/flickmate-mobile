'use client'
import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Smile,
  CloudRain,
  Zap,
  Coffee,
  Mountain,
  Heart,
  Activity,
  Radio,
  Orbit,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { type Feature, request, duration, linkFor, territories, type Provider } from '@/lib/catalog'
import { moods, type Criteria, genreList } from '@/lib/discovery'
import { useMarket } from '@/hooks/use-market'
import { useResource } from '@/hooks/use-catalog'
import { Poster, Rail, Retry } from '@/components/cinema'
import { Verdict } from '@/components/verdict'
import Link from 'next/link'
const icons = [Smile, CloudRain, Zap, Coffee, Mountain, Heart, Activity, Radio, Orbit]
const languages = {
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  kn: 'Kannada',
  mr: 'Marathi',
  bn: 'Bengali',
  pa: 'Punjabi',
  en: 'English',
  ja: 'Japanese',
  ko: 'Korean',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  zh: 'Chinese',
}
type ResponseData = {
  data: {
    recommendations: (Feature & { reason: string })[]
    filters: Criteria
    ai: boolean
    pages: number
    caution: boolean
  }
}
function Discover() {
  const params = useSearchParams(),
    genre = params.get('genre'),
    [selected, choose] = useState<string[]>([]),
    [query, set] = useState(''),
    [turns, remember] = useState<string[]>([]),
    [page, go] = useState(1)
  const [filters, change] = useState<Record<string, string>>(genre ? { genre } : {})
  const { region, changeRegion: location } = useMarket()
  const providers = useResource<Provider[]>(
    '/api/catalog?name=providers&region=' + region + '&type=' + (filters.type || 'movie'),
  )
  const search = useMutation({
    mutationFn: (body: unknown) => request<ResponseData>('/api/recommendations', body),
    onSuccess: ({ data }) => {
      try {
        sessionStorage.fmDiscovery = JSON.stringify(
          data.recommendations.flatMap((m) => m.genreIds).slice(0, 16),
        )
      } catch {}
    },
  })
  const data = search.data?.data
  function submit(next = 1) {
    const history = [...turns, ...(query.trim() ? [query.trim()] : [])].slice(-8)
    const { actor, director, decade, ...fields } = filters
    const active = Object.fromEntries(Object.entries(fields).filter(([, v]) => v))
    search.mutate({
      history,
      page: next,
      region,
      moods: selected,
      filters: next > 1 ? { ...data?.filters, ...active } : active,
      userPreferences: {
        favoriteActors: actor ? [actor] : [],
        favoriteDirectors: director ? [director] : [],
        preferredDecades: decade ? [decade] : [],
      },
    })
    go(next)
    remember(history)
    set('')
  }
  function select(field: string, label: string, options: Record<string, string>) {
    return (
      <label className="text-sm">
        {label}
        <select
          className="field mt-1"
          value={filters[field] || ''}
          onChange={(e) =>
            change({
              ...filters,
              [field]: e.target.value,
              ...(field === 'type' ? { provider: '', genre: '' } : {}),
            })
          }
        >
          <option value="">Any</option>
          {Object.entries(options).map(([k, n]) => (
            <option value={k} key={k}>
              {n}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <div className="frame stacks">
      <div>
        <p className="kicker">
          <Sparkles size={17} />
          Discover
        </p>
        <h1>What are you in the mood for?</h1>
        <div className="actions my-5">
          <Link className="chip" href="/streaming">
            Streaming services
          </Link>
          <Link className="chip" href="/upcoming">
            Upcoming releases
          </Link>
        </div>
        <p className="subtitle">Pick a few moods, describe a film or combine both.</p>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
        {Object.keys(moods).map((m, i) => {
          const Icon = icons[i],
            active = selected.includes(m)
          return (
            <button
              key={m}
              onClick={() => choose(active ? selected.filter((x) => x !== m) : [...selected, m])}
              aria-pressed={active}
              className="flex flex-col gap-3 items-center py-5 bg-card rounded-lg border border-white/10 hover:border-white/40 aria-pressed:border-primary aria-pressed:bg-primary/15 text-xs sm:text-sm"
            >
              <Icon
                color={
                  [
                    '#ffc75a',
                    '#8cb8ff',
                    '#ff944d',
                    '#7cdbc3',
                    '#73becf',
                    '#ff7f97',
                    '#ec725f',
                    '#c9a0ff',
                    '#82aff7',
                  ][i]
                }
              />
              {m}
            </button>
          )
        })}
      </div>
      <form
        className="stacks"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {!!turns.length && (
          <div className="actions text-sm">
            {turns.map((v, i) => (
              <span className="subtitle break-all" key={i}>
                {i ? '→ ' : ''}
                {v}
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-3 max-sm:flex-col">
          <input
            className="field py-4!"
            value={query}
            maxLength={400}
            onChange={(e) => set(e.target.value)}
            aria-label="Describe what to watch"
            placeholder={
              turns.length
                ? 'Refine your picks, e.g. less violent, more psychological'
                : 'Try “something like Interstellar”'
            }
          />
          <button className="act hot shrink-0" disabled={search.isPending}>
            <Sparkles />
            {search.isPending ? 'Searching…' : turns.length ? 'Refine picks' : 'Find my picks'}
          </button>
        </div>
        <details open={!!genre || undefined}>
          <summary className="font-medium">
            <SlidersHorizontal className="inline mr-2" size={17} />
            Advanced filters
          </summary>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-5">
            {select('type', 'Content type', { movie: 'Movies', tv: 'TV shows' })}
            {select('genre', 'Genre', genreList)}
            {select('language', 'Language', languages)}
            {select('country', 'Origin', { ...territories, KR: 'South Korea', CN: 'China' })}
            <label className="text-sm">
              Streaming region
              <select
                className="field mt-1"
                value={region}
                onChange={(e) => {
                  location(e.target.value)
                  change({ ...filters, provider: '' })
                }}
              >
                {Object.entries(territories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {select(
              'provider',
              'Streaming service',
              Object.fromEntries(providers.data?.map((p) => [p.provider_id, p.provider_name]) || []),
            )}
            {Object.entries({
              year: 'Release year',
              runtime: 'Max minutes',
              certificate: 'Certificate',
              actor: 'Actor',
              director: 'Director',
              decade: 'Decade',
            }).map(([k, v]) => (
              <label key={k} className="text-sm">
                {v}
                <input
                  className="field mt-1"
                  type={['actor', 'director', 'certificate'].includes(k) ? 'text' : 'number'}
                  placeholder={k === 'certificate' ? 'U, UA, PG…' : k === 'decade' ? '1990' : ''}
                  value={filters[k] || ''}
                  onChange={(e) => change({ ...filters, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          {providers.isError && <Retry retry={() => providers.refetch()} />}
        </details>
        <div className="actions">
          <button
            type="button"
            className="text-sm subtitle hover:text-white"
            onClick={() => {
              choose([])
              change({})
              remember([])
              set('')
              search.reset()
              go(1)
            }}
          >
            Reset discovery
          </button>
        </div>
      </form>
      {search.isPending ? (
        <Rail title="Finding titles" loading />
      ) : search.isError ? (
        <div role="alert">
          {search.error.message}{' '}
          <button className="act" onClick={() => submit()}>
            Retry
          </button>
        </div>
      ) : data ? (
        <>
          <h2 className="section-title">Your picks</h2>
          <p className="subtitle text-sm">
            {data.ai ? '' : 'Using catalog filters.'} Availability in{' '}
            {territories[region]}.{' '}
            {data.caution
              ? 'Action, horror, crime and war genres excluded. Other titles may still contain violence.'
              : ''}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {data.recommendations.map((m) => (
              <div key={m.id}>
                <Poster item={m} showVerdict={false} />
                <Verdict compact mediaKey={m.mediaType + ':' + m.id} />
                <div className="text-sm mt-2">
                  {[duration(m.runtime), m.certificate].filter(Boolean).join(' · ')}
                </div>
                <p className="subtitle text-sm mt-2">{m.reason}</p>
                <Link className="block mt-2 text-xs text-rose-300" href={linkFor(m) + '#stream'}>
                  {m.providers.map((p) => p.provider_name).join(', ') || 'No subscription listed'}
                </Link>
              </div>
            ))}
          </div>
          {!data.recommendations.length && (
            <p>No matches in this batch. Try another page or loosen a filter.</p>
          )}
          <div className="actions">
            <button className="act" disabled={page === 1} onClick={() => submit(page - 1)}>
              Previous
            </button>
            {page}
            <button className="act" disabled={page >= data.pages} onClick={() => submit(page + 1)}>
              Next
            </button>
          </div>
        </>
      ) : (
        <div className="actions">
          {['A psychological thriller', 'A comedy under two hours', 'Something for family movie night'].map(
            (v) => (
              <button key={v} className="chip" onClick={() => set(v)}>
                {v}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}
export default function Page() {
  return (
    <Suspense>
      <Discover />
    </Suspense>
  )
}
