'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, RotateCcw, X } from 'lucide-react'
import { Grid, Retry } from '@/components/cinema'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import { useResource } from '@/hooks/use-catalog'
import { animeGenres } from '@/lib/catalog'
import type { NormalizedMedia } from '@/lib/media'

const formats = [
  { id: '', label: 'All' },
  { id: 'tv', label: 'Series' },
  { id: 'movie', label: 'Movies' },
]
const latest = new Date().getUTCFullYear() + 1
const years = Array.from({ length: latest - 1899 }, (_, i) => String(latest - i))

function AnimeCatalog() {
  const search = useSearchParams()
  const q = search.get('q')?.trim().slice(0, 120) || ''
  const type = formats.find((f) => f.id === search.get('type'))?.id || ''
  const year = years.find((y) => y === search.get('year')) || ''
  const genre = animeGenres.find((g) => g.name === search.get('genre'))?.name || ''
  const page = Math.max(1, Math.min(q ? 250 : 500, parseInt(search.get('page') || '1', 10) || 1))
  const [input, setInput] = useState(q)
  const filters = { q, type, genre, year }
  const active = !!(q || type || genre || year)
  function params(values: typeof filters, position: number) {
    const result = new URLSearchParams()
    for (const [key, value] of Object.entries(values)) if (value) result.set(key, value)
    if (position > 1) result.set('page', String(position))
    return result.toString()
  }
  const titles = useResource<{ items: NormalizedMedia[]; pages: number }>(
    '/api/catalog?name=anime&' + params(filters, page),
  )
  function update(changes: Partial<typeof filters>, position = 1) {
    const next = { ...filters, q: input.trim(), ...changes }
    setInput(next.q)
    const query = params(next, position)
    window.history.replaceState(null, '', query ? '/anime?' + query : '/anime')
    if (position !== page) window.scrollTo(0, 0)
  }
  return (
    <section className="frame stacks">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="my-0!">Anime</h1>
        <div className="flex gap-2" role="group" aria-label="Anime format">
          {formats.map((f) => (
            <button
              key={f.id}
              className="chip"
              aria-pressed={type === f.id}
              onClick={() => update({ type: f.id })}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <form
        role="search"
        aria-label="Anime"
        className="grid grid-cols-2 md:grid-cols-[minmax(0,1fr)_11rem_9rem] gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          update({})
        }}
      >
        <div className="col-span-2 md:col-span-1 flex gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <input
              className="field pr-11! h-12"
              aria-label="Search anime"
              placeholder="Search anime by title"
              maxLength={120}
              enterKeyHint="search"
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                if (!e.target.value && q) update({ q: '' })
              }}
            />
            {(input || q) && (
              <button
                type="button"
                className="absolute inset-y-0 right-0 px-3 text-zinc-400 hover:text-white"
                aria-label="Clear search"
                onClick={() => update({ q: '' })}
              >
                <X size={18} />
              </button>
            )}
          </div>
          <button type="submit" className="act hot px-3! h-12" aria-label="Search titles">
            <Search />
            <span className="hidden lg:inline">Search</span>
          </button>
        </div>
        <select
          className="field h-12 text-sm"
          aria-label="Genre"
          value={genre}
          onChange={(e) => update({ genre: e.target.value })}
        >
          <option value="">All genres</option>
          {animeGenres.map((g) => (
            <option key={g.name}>{g.name}</option>
          ))}
        </select>
        <select
          className="field h-12 text-sm"
          aria-label="Release year"
          value={year}
          onChange={(e) => update({ year: e.target.value })}
        >
          <option value="">All years</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </form>
      {active && (
        <div className="actions justify-between">
          <p className="subtitle break-words min-w-0" role="status">
            {q ? 'Results for “' + q + '”' : 'Filtered anime'}
          </p>
          <button className="chip" onClick={() => update({ q: '', type: '', genre: '', year: '' })}>
            <RotateCcw size={14} />
            Reset all
          </button>
        </div>
      )}
      {titles.isError ? (
        <Retry retry={() => titles.refetch()} />
      ) : !titles.data ? (
        <div className="poster-grid" aria-label="Loading anime" aria-busy="true">
          {Array.from({ length: 10 }, (_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          {titles.data.items.length ? (
            <Grid items={titles.data.items} />
          ) : (
            <p role="status" className="panel subtitle">
              {titles.data.pages > 1
                ? 'No matching anime on this page. Try another page or change your filters.'
                : 'No anime found. Try another title or change your filters.'}
            </p>
          )}
          {(titles.data.pages > 1 || page > 1) && (
            <nav className="actions justify-center" aria-label="Anime pages">
              <button className="act" disabled={page <= 1} onClick={() => update({ q }, page - 1)}>
                Previous
              </button>
              <span className="text-sm">
                {page} / {Math.max(page, titles.data.pages)}
              </span>
              <button
                className="act"
                disabled={page >= titles.data.pages}
                onClick={() => update({ q }, page + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  )
}
export default function Anime() {
  return (
    <Suspense>
      <AnimeCatalog />
    </Suspense>
  )
}
