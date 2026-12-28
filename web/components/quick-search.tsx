'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { useShelf, useResource } from '@/hooks/use-catalog'
import { MOVIE_GENRES, TV_GENRES } from '@/lib/genres'
import { linkFor } from '@/lib/catalog'
type Hit = {
  id: number
  name: string
  title: string
  media_type: 'movie' | 'tv' | 'person'
  known_for_department?: string
  known_for?: { id: number; title: string; media_type: 'movie' | 'tv' }[]
  release_date?: string
  first_air_date?: string
}
function near(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false
  const short = a.length <= b.length ? a : b,
    long = short === a ? b : a
  let n = 0
  while (n < short.length && short[n] === long[n]) n++
  return short.slice(n + Number(a.length === b.length)) === long.slice(n + 1)
}
export function QuickSearch({ close }: { close: () => void }) {
  const router = useRouter()
  const [value, set] = useState(''),
    [query, search] = useState(''),
    [type, filter] = useState('multi'),
    [recent, save] = useState<string[]>([]),
    [index, select] = useState(-1)
  useEffect(() => {
    try {
      save(JSON.parse(localStorage.fmRecent || '[]'))
    } catch {}
  }, [])
  useEffect(() => {
    const timer = setTimeout(() => search(value.trim()), 250)
    select(-1)
    return () => clearTimeout(timer)
  }, [value, type])
  const trending = useShelf('week', 1, '', type === 'multi')
  const results = useResource<{ data: { results: Hit[] } }>(
    '/api/search?type=' + type + '&q=' + encodeURIComponent(query),
    !!query && type !== 'collections',
  )
  const collections = useResource<{ name: string; id: string }[]>(
    '/api/collections?q=' + encodeURIComponent(query),
    !!query && (type === 'multi' || type === 'collections'),
  )
  const hits =
    type === 'collections'
      ? []
      : query
        ? (results.data?.data.results || [])
            .slice(0, 9)
            .map((m) => ({
              name: m.name || m.title,
              href:
                m.media_type === 'person'
                  ? '/person/' + m.id
                  : linkFor({ id: m.id, mediaType: m.media_type }),
              detail:
                m.known_for_department ||
                [
                  m.media_type === 'tv' ? 'TV show' : 'Movie',
                  (m.release_date || m.first_air_date)?.slice(0, 4),
                ]
                  .filter(Boolean)
                  .join(' · '),
            }))
        : (trending.data?.items || [])
            .slice(0, 6)
            .map((m) => ({ name: m.title, href: linkFor(m), detail: 'Trending' }))
  if (query && ['collections', 'multi'].includes(type) && collections.data)
    for (const c of collections.data.slice(0, 5))
      hits.unshift({ name: c.name, href: '/collections/' + c.id, detail: 'Collection' })
  if (query && type === 'multi')
    for (const [id, name] of Object.entries({ ...MOVIE_GENRES, ...TV_GENRES }))
      if (name.toLowerCase().startsWith(query.toLowerCase()))
        hits.unshift({ name, detail: 'Genre', href: '/discover?genre=' + id })
  if (query && type === 'multi' && !hits.length && !results.isLoading) {
    for (const m of trending.data?.items || [])
      if (near(query.toLowerCase(), m.title.toLowerCase()))
        hits.push({ name: m.title, href: linkFor(m), detail: 'Close match' })
    for (const [id, name] of Object.entries({ ...MOVIE_GENRES, ...TV_GENRES }))
      if (near(query.toLowerCase(), name.toLowerCase()))
        hits.push({ name, href: '/discover?genre=' + id, detail: 'Similar genre' })
  }
  if (query)
    hits.sort(
      (a, b) =>
        Number(b.name.toLowerCase() === query.toLowerCase()) -
        Number(a.name.toLowerCase() === query.toLowerCase()),
    )
  function remember() {
    if (value.trim())
      try {
        localStorage.fmRecent = JSON.stringify(
          [value.trim(), ...recent.filter((x) => x !== value.trim())].slice(0, 6),
        )
      } catch {}
    close()
  }
  return (
    <div className="stacks">
      <form
        className="actions flex-nowrap!"
        onSubmit={(e) => {
          e.preventDefault()
          const dest =
            (value.trim() === query
              ? hits[index]?.href || (type !== 'multi' ? hits[0]?.href : undefined)
              : undefined) || (value.trim() ? '/search?q=' + encodeURIComponent(value.trim()) : null)
          if (dest) {
            remember()
            router.push(dest)
          }
        }}
      >
        <input
          autoFocus
          className="field"
          aria-label="Search catalog"
          aria-activedescendant={index >= 0 ? 'hit-' + index : undefined}
          maxLength={120}
          placeholder="Titles, people, genres or collections"
          value={value}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (value.trim() !== query) return
            if (['ArrowUp', 'ArrowDown'].includes(e.key) && hits.length) {
              e.preventDefault()
              const pos =
                (index + (e.key === 'ArrowDown' ? 1 : index === -1 ? 0 : -1) + hits.length) % hits.length
              select(pos)
              document.getElementById('hit-' + pos)?.scrollIntoView({ block: 'nearest' })
            }
          }}
        />
        <button className="circle" aria-label="Search results">
          <Search />
        </button>
      </form>
      <div className="actions">
        {['multi', 'movie', 'tv', 'person', 'collections'].map((t, i) => (
          <button key={t} className="chip" aria-pressed={type === t} onClick={() => filter(t)}>
            {['All', 'Movies', 'TV Shows', 'People', 'Collections'][i]}
          </button>
        ))}
      </div>
      {!query && !!recent.length && (
        <div className="actions">
          {recent.map((v) => (
            <button className="chip" key={v} onClick={() => set(v)}>
              {v}
            </button>
          ))}
          <button
            onClick={() => {
              save([])
              localStorage.removeItem('fmRecent')
            }}
          >
            Clear
          </button>
        </div>
      )}
      <div>
        {!query && <p className="kicker">Trending now</p>}
        {hits.map((m, i) => (
          <Link
            key={m.href}
            id={'hit-' + i}
            className={
              'flex items-center justify-between gap-3 py-3 px-2 rounded hover:bg-white/10 ' +
              (i === index ? 'bg-white/10' : '')
            }
            href={m.href}
            onClick={remember}
          >
            {m.name}
            <small className="subtitle shrink-0">{m.detail}</small>
          </Link>
        ))}
        {query && results.isLoading
          ? 'Searching…'
          : query && !hits.length
            ? results.isError
              ? 'Search unavailable'
              : 'No matches yet. Try a different spelling.'
            : null}
      </div>
    </div>
  )
}
