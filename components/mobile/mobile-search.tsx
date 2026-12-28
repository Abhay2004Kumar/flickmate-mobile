'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search as SearchIcon, Users } from 'lucide-react'
import Image from 'next/image'
import { MobileMovieCard } from '@/components/mobile/mobile-movie-card'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import { useSearch } from '@/hooks/use-search'

type FilterType = 'multi' | 'movie' | 'tv'

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'multi', label: 'All' },
  { key: 'movie', label: 'Movies' },
  { key: 'tv', label: 'TV' },
]

export function MobileSearchContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [query, setQuery] = useState(searchParams?.get('q') || '')
  const [type, setType] = useState<FilterType>('multi')
  const [page, setPage] = useState(1)
  const [accumulated, setAccumulated] = useState<ReturnType<typeof useSearch>['data']>()

  const { data, isLoading, isFetching } = useSearch({ q: query, type, page })

  useEffect(() => {
    setPage(1)
  }, [query, type])

  useEffect(() => {
    if (!data) return
    setAccumulated((prev) =>
      page === 1 ? data : { ...data, items: [...(prev?.items ?? []), ...data.items] }
    )
  }, [data, page])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) router.replace(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  const items = accumulated?.items ?? []
  const people = accumulated?.people ?? []

  return (
    <div className="bg-flickmate min-h-screen px-4 pt-4">
      <form onSubmit={handleSubmit} className="relative mb-4">
        <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-flickmate-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search movies, TV shows..."
          className="w-full h-11 pl-10 pr-4 rounded-xl bg-flickmate-tertiary border border-flickmate text-flickmate text-sm placeholder:text-flickmate-muted focus:outline-none focus:border-flickmate-red"
        />
      </form>

      <div className="flex gap-2 mb-5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setType(f.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
              type === f.key
                ? 'bg-flickmate-red border-flickmate-red text-white'
                : 'bg-flickmate-secondary border-flickmate text-flickmate-secondary'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!query.trim() ? (
        <div className="text-center py-16 px-4">
          <SearchIcon className="w-10 h-10 text-flickmate-muted mx-auto mb-3" />
          <p className="text-sm text-flickmate-muted">Search for movies, TV shows, and actors.</p>
        </div>
      ) : isLoading && page === 1 ? (
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-4">
            {items.map((item, i) => (
              <MobileMovieCard key={`${item.mediaType}-${item.id}-${i}`} media={item} priority={i < 4} />
            ))}
          </div>

          {data && page < data.totalPages && (
            <div className="text-center mt-6 pb-4">
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={isFetching}
                className="px-6 py-2.5 rounded-xl bg-flickmate-tertiary border border-flickmate text-flickmate text-sm font-medium"
              >
                {isFetching ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}

          {type === 'multi' && people.length > 0 && (
            <div className="mt-8 pb-4">
              <h2 className="text-sm font-bold text-flickmate mb-3">People</h2>
              <div className="grid grid-cols-4 gap-3">
                {people.map((person) => (
                  <a href={"/person/"+person.id} key={person.id} className="text-center">
                    <div className="w-full aspect-square rounded-full overflow-hidden bg-flickmate-tertiary relative mb-1.5">
                      {person.profileUrl ? (
                        <Image src={person.profileUrl} alt={person.name} fill sizes="80px" className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Users className="w-5 h-5 text-flickmate-muted" />
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-flickmate truncate">{person.name}</p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16 px-4">
          <p className="text-sm text-flickmate-muted">No results found for &ldquo;{query}&rdquo;.</p>
        </div>
      )}
    </div>
  )
}
