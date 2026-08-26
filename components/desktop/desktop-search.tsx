'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { Grid, List, Search, SlidersHorizontal, Users } from 'lucide-react'
import Image from 'next/image'
import SmartSearchWidget from '@/components/smart-search-widget'
import { PageShell } from '@/components/layout/page-shell'
import { MediaCard } from '@/components/media/media-card'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import { MediaListRow } from '@/components/media/media-list-row'
import { EmptyState } from '@/components/media/empty-state'
import { StaggerGroup, StaggerItem } from '@/components/ui/fade-in'
import { useSearch } from '@/hooks/use-search'
import { MOVIE_GENRES } from '@/lib/genres'
import type { NormalizedMedia } from '@/lib/media'

const genres = Object.entries(MOVIE_GENRES).map(([id, name]) => ({ id: Number(id), name }))

const sortOptions = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'popularity.asc', label: 'Least Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'vote_average.asc', label: 'Lowest Rated' },
  { value: 'release_date.desc', label: 'Newest' },
  { value: 'release_date.asc', label: 'Oldest' },
]

const currentYear = new Date().getFullYear()

export function DesktopSearchContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState(searchParams?.get('q') || '')
  const [page, setPage] = useState(1)
  const [accumulated, setAccumulated] = useState<NormalizedMedia[]>([])

  const [selectedType, setSelectedType] = useState<'all' | 'movie' | 'tv' | 'person'>('all')
  const [selectedGenre, setSelectedGenre] = useState<string>('all')
  const [yearRange, setYearRange] = useState<number[]>([1900, currentYear])
  const [ratingRange, setRatingRange] = useState<number[]>([0, 10])
  const [sortBy, setSortBy] = useState('popularity.desc')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFilters, setShowFilters] = useState(false)

  const apiType = selectedType === 'all' ? 'multi' : selectedType

  const { data, isLoading, isFetching } = useSearch({
    q: searchQuery,
    type: apiType,
    page,
    genre: selectedGenre !== 'all' ? selectedGenre : undefined,
    yearMin: yearRange[0] !== 1900 ? String(yearRange[0]) : undefined,
    yearMax: yearRange[1] !== currentYear ? String(yearRange[1]) : undefined,
    ratingMin: ratingRange[0] !== 0 ? String(ratingRange[0]) : undefined,
    ratingMax: ratingRange[1] !== 10 ? String(ratingRange[1]) : undefined,
    sortBy,
  })

  // Reset accumulation whenever the query or any filter changes (a "new" search)
  useEffect(() => {
    setPage(1)
    setAccumulated([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, apiType, selectedGenre, yearRange[0], yearRange[1], ratingRange[0], ratingRange[1], sortBy])

  useEffect(() => {
    if (!data) return
    setAccumulated((prev) => (page === 1 ? data.items : [...prev, ...data.items]))
  }, [data, page])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  const loadMore = () => {
    if (data && page < data.totalPages) setPage((p) => p + 1)
  }

  const resetFilters = () => {
    setSelectedType('all')
    setSelectedGenre('all')
    setYearRange([1900, currentYear])
    setRatingRange([0, 10])
    setSortBy('popularity.desc')
  }

  const people = data?.people ?? []
  const showPeople = (selectedType === 'all' || selectedType === 'person') && people.length > 0

  return (
    <div className="bg-flickmate min-h-screen">
      <PageShell className="py-6! sm:py-8!">
        <div className="text-center mb-8 sm:mb-12">
          <div className="relative overflow-hidden rounded-3xl bg-flickmate-secondary/40 border border-flickmate p-8 sm:p-12 mb-8">
            <h1 className="text-hero text-flickmate mb-4">Discover Content</h1>
            <p className="text-base sm:text-lg text-flickmate-secondary mb-6 sm:mb-8 max-w-2xl mx-auto">
              Search through millions of movies, TV shows, and discover your next favorite story
            </p>

            <form onSubmit={handleSearch} className="relative w-full max-w-2xl mx-auto mb-6">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-flickmate-muted w-5 h-5" />
              <Input
                type="text"
                placeholder="Search movies, TV shows, actors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-5 py-5 text-base bg-flickmate-tertiary border-flickmate text-flickmate rounded-2xl"
              />
            </form>

            <div className="max-w-2xl mx-auto">
              <SmartSearchWidget
                onSearch={(query) => {
                  setSearchQuery(query)
                  router.push(`?q=${encodeURIComponent(query)}`)
                }}
                currentQuery={searchQuery}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="border-flickmate bg-flickmate-secondary text-flickmate-secondary hover:text-flickmate"
            >
              <SlidersHorizontal className="w-4 h-4 mr-2" />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </Button>

            <div className="flex border border-flickmate bg-flickmate-secondary rounded-xl overflow-hidden">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode('grid')}
                className={`rounded-none border-0 px-4 ${viewMode === 'grid' ? 'bg-flickmate-red text-white' : 'text-flickmate-secondary'}`}
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode('list')}
                className={`rounded-none border-0 px-4 border-l border-flickmate ${viewMode === 'list' ? 'bg-flickmate-red text-white' : 'text-flickmate-secondary'}`}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {showFilters && (
          <Card className="card-flickmate mb-10">
            <CardContent className="p-6 sm:p-8 space-y-6">
              <div>
                <label className="text-flickmate font-semibold mb-3 block">Content Type</label>
                <Tabs value={selectedType} onValueChange={(v) => setSelectedType(v as typeof selectedType)}>
                  <TabsList className="grid w-full grid-cols-4 bg-flickmate-tertiary border border-flickmate h-auto p-1 rounded-xl">
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="movie">Movies</TabsTrigger>
                    <TabsTrigger value="tv">TV</TabsTrigger>
                    <TabsTrigger value="person">People</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {selectedType !== 'person' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="text-flickmate font-medium mb-2 block text-sm">Genre</label>
                    <Select value={selectedGenre} onValueChange={setSelectedGenre}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="All Genres" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Genres</SelectItem>
                        {genres.map((genre) => (
                          <SelectItem key={genre.id} value={genre.id.toString()}>
                            {genre.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-flickmate font-medium mb-2 block text-sm">
                      Year Range: {yearRange[0]} - {yearRange[1]}
                    </label>
                    <Slider value={yearRange} onValueChange={setYearRange} min={1900} max={currentYear} step={1} />
                  </div>

                  <div>
                    <label className="text-flickmate font-medium mb-2 block text-sm">
                      Rating: {ratingRange[0]} - {ratingRange[1]}
                    </label>
                    <Slider value={ratingRange} onValueChange={setRatingRange} min={0} max={10} step={0.1} />
                  </div>
                </div>
              )}

              <Separator className="bg-flickmate" />

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <label className="text-flickmate font-medium text-sm">Sort by:</label>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full sm:w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sortOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button variant="outline" onClick={resetFilters} className="border-flickmate text-flickmate-secondary">
                  Reset Filters
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {searchQuery ? (
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-flickmate mb-4">
              {isLoading && page === 1
                ? 'Searching...'
                : `${(data?.totalResults ?? 0).toLocaleString()} results for "${searchQuery}"`}
            </h2>

            {isLoading && page === 1 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
                {Array.from({ length: 10 }).map((_, i) => (
                  <MediaCardSkeleton key={i} />
                ))}
              </div>
            ) : accumulated.length > 0 ? (
              <>
                {viewMode === 'grid' ? (
                  <StaggerGroup className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
                    {accumulated.map((item, i) => (
                      <StaggerItem key={`${item.mediaType}-${item.id}-${i}`}>
                        <MediaCard media={item} priority={i < 5} />
                      </StaggerItem>
                    ))}
                  </StaggerGroup>
                ) : (
                  <div className="space-y-3">
                    {accumulated.map((item, i) => (
                      <MediaListRow key={`${item.mediaType}-${item.id}-${i}`} media={item} />
                    ))}
                  </div>
                )}

                {data && page < data.totalPages && (
                  <div className="text-center mt-8">
                    <Button onClick={loadMore} disabled={isFetching} className="btn-flickmate-primary px-8 py-3">
                      {isFetching ? 'Loading...' : 'Load More Results'}
                    </Button>
                    <p className="text-flickmate-muted text-sm mt-2">
                      Showing {accumulated.length} of {(data?.totalResults ?? 0).toLocaleString()} results
                    </p>
                  </div>
                )}
              </>
            ) : (
              <EmptyState
                icon={Search}
                title="No results found"
                description="Try adjusting your search terms or filters to find what you're looking for."
                actionLabel="Clear All Filters"
                onAction={resetFilters}
              />
            )}

            {showPeople && (
              <section className="mt-12">
                <h3 className="text-section-title text-flickmate mb-4">People</h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                  {people.map((person) => (
                    <div key={person.id} className="text-center">
                      <div className="w-full aspect-square rounded-full overflow-hidden bg-flickmate-tertiary relative mb-2">
                        {person.profileUrl ? (
                          <Image src={person.profileUrl} alt={person.name} fill className="object-cover" sizes="120px" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Users className="w-6 h-6 text-flickmate-muted" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-flickmate truncate">{person.name}</p>
                      {person.knownForDepartment && (
                        <p className="text-xs text-flickmate-muted truncate">{person.knownForDepartment}</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <EmptyState
            icon={Search}
            title="Start your search"
            description="Enter a movie title, TV show, actor name, or any keyword above to discover amazing content from our extensive database."
          />
        )}
      </PageShell>
    </div>
  )
}

export function DesktopSearchLoading() {
  return (
    <div className="min-h-screen bg-flickmate flex items-center justify-center">
      <div className="text-center py-16">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-flickmate-red mx-auto mb-4" />
        <p className="text-flickmate">Loading search...</p>
      </div>
    </div>
  )
}
