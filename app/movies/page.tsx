'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Film, Grid, List, Search } from 'lucide-react'
import { PageShell } from '@/components/layout/page-shell'
import { MediaCard } from '@/components/media/media-card'
import { MediaCardSkeleton } from '@/components/media/media-card-skeleton'
import { MediaListRow } from '@/components/media/media-list-row'
import { GenreFilter } from '@/components/media/genre-filter'
import { EmptyState } from '@/components/media/empty-state'
import { StaggerGroup, StaggerItem } from '@/components/ui/fade-in'
import { useMovies, type MovieCategory } from '@/hooks/use-movies'
import { useSearch } from '@/hooks/use-search'
import { MOVIE_GENRES, genreMapToList } from '@/lib/genres'

const categories: { id: MovieCategory; name: string }[] = [
  { id: 'popular', name: 'Popular' },
  { id: 'now_playing', name: 'Now Playing' },
  { id: 'upcoming', name: 'Upcoming' },
  { id: 'top_rated', name: 'Top Rated' },
]

const GENRE_LIST = genreMapToList(MOVIE_GENRES)

export default function MoviesPage() {
  const [category, setCategory] = useState<MovieCategory>('popular')
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [activeQuery, setActiveQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null)

  const isSearchMode = activeQuery.trim().length > 0

  const moviesQuery = useMovies(category, page)
  const searchQuery = useSearch({ q: activeQuery, type: 'movie', page })

  const { items, totalPages, isLoading } = isSearchMode
    ? {
        items: searchQuery.data?.items ?? [],
        totalPages: searchQuery.data?.totalPages ?? 1,
        isLoading: searchQuery.isLoading,
      }
    : {
        items: moviesQuery.data?.items ?? [],
        totalPages: moviesQuery.data?.totalPages ?? 1,
        isLoading: moviesQuery.isLoading,
      }

  const visibleItems = selectedGenre ? items.filter((item) => item.genreIds.includes(selectedGenre)) : items

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setActiveQuery(searchInput)
    setPage(1)
  }

  const clearSearch = () => {
    setSearchInput('')
    setActiveQuery('')
    setPage(1)
  }

  return (
    <div className="bg-flickmate min-h-screen">
      <PageShell>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-section-title text-flickmate flex items-center gap-3 mb-1">
              <Film className="w-7 h-7 text-flickmate-red" />
              {isSearchMode ? 'Search Results' : categories.find((c) => c.id === category)?.name}
            </h1>
            <p className="text-flickmate-secondary text-sm">
              {isSearchMode ? `Showing results for "${activeQuery}"` : 'Discover amazing movies from around the world'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className={viewMode === 'grid' ? 'bg-flickmate-red hover:bg-flickmate-red-hover text-white border-0' : 'border-flickmate text-flickmate-secondary'}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
              className={viewMode === 'list' ? 'bg-flickmate-red hover:bg-flickmate-red-hover text-white border-0' : 'border-flickmate text-flickmate-secondary'}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1">
            <Input
              placeholder="Search movies..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="input-flickmate h-11"
            />
            <Button type="submit" size="icon" className="btn-flickmate-primary h-11 w-11 shrink-0">
              <Search className="w-4 h-4" />
            </Button>
            {isSearchMode && (
              <Button type="button" variant="outline" onClick={clearSearch} className="border-flickmate text-flickmate-secondary h-11 shrink-0">
                Clear
              </Button>
            )}
          </form>

          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value as MovieCategory)
              setPage(1)
              clearSearch()
            }}
            disabled={isSearchMode}
          >
            <SelectTrigger className={`h-11 md:w-56 ${isSearchMode ? 'opacity-50' : ''}`}>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="mb-6">
          <GenreFilter genres={GENRE_LIST} selected={selectedGenre} onSelect={setSelectedGenre} />
        </div>

        {isLoading ? (
          <div className={viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6' : 'space-y-3'}>
            {Array.from({ length: 10 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        ) : visibleItems.length > 0 ? (
          viewMode === 'grid' ? (
            <StaggerGroup className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
              {visibleItems.map((item, i) => (
                <StaggerItem key={`${item.mediaType}-${item.id}`}>
                  <MediaCard media={item} priority={i < 5} />
                </StaggerItem>
              ))}
            </StaggerGroup>
          ) : (
            <div className="space-y-3">
              {visibleItems.map((item) => (
                <MediaListRow key={`${item.mediaType}-${item.id}`} media={item} />
              ))}
            </div>
          )
        ) : (
          <EmptyState
            icon={Film}
            title="No movies found"
            description={isSearchMode ? 'Try adjusting your search query or browse our categories instead.' : 'No movies available in this category at the moment.'}
            actionLabel={isSearchMode ? 'Browse Categories' : undefined}
            onAction={isSearchMode ? clearSearch : undefined}
          />
        )}

        {!isLoading && visibleItems.length > 0 && totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 mt-10">
            <Button
              variant="outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="border-flickmate text-flickmate-secondary"
            >
              Previous
            </Button>
            <span className="text-sm text-flickmate-muted px-2">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="border-flickmate text-flickmate-secondary"
            >
              Next
            </Button>
          </div>
        )}
      </PageShell>
    </div>
  )
}
