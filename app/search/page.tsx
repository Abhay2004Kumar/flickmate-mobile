'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { Search, Star, Film, Tv, Users, SlidersHorizontal, Grid, List } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import SmartSearchWidget from '@/components/smart-search-widget'

interface SearchResult {
  id: number
  title?: string
  name?: string
  media_type: 'movie' | 'tv' | 'person'
  poster_path?: string
  profile_path?: string
  vote_average?: number
  release_date?: string
  first_air_date?: string
  overview?: string
  genre_ids?: number[]
  known_for_department?: string
}

interface SearchResponse {
  success: boolean
  data: {
    results: SearchResult[]
    total_results: number
    total_pages: number
  }
}

const genres = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 10770, name: 'TV Movie' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' }
]

const sortOptions = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'popularity.asc', label: 'Least Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'vote_average.asc', label: 'Lowest Rated' },
  { value: 'release_date.desc', label: 'Newest' },
  { value: 'release_date.asc', label: 'Oldest' }
]

function SearchPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState(searchParams?.get('q') || '')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [totalResults, setTotalResults] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  
  // Filters
  const [selectedType, setSelectedType] = useState<'all' | 'movie' | 'tv' | 'person'>('all')
  const [selectedGenre, setSelectedGenre] = useState<string>('all')
  const [yearRange, setYearRange] = useState<number[]>([1900, new Date().getFullYear()])
  const [ratingRange, setRatingRange] = useState<number[]>([0, 10])
  const [sortBy, setSortBy] = useState('popularity.desc')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  
  const [showFilters, setShowFilters] = useState(false)

  const searchContent = useCallback(async (page = 1) => {
    if (!searchQuery.trim()) return

    setLoading(true)
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        page: page.toString(),
        ...(selectedType !== 'all' && { type: selectedType }),
        ...(selectedGenre && selectedGenre !== 'all' && { genre: selectedGenre }),
        ...(yearRange[0] !== 1900 && { year_min: yearRange[0].toString() }),
        ...(yearRange[1] !== new Date().getFullYear() && { year_max: yearRange[1].toString() }),
        ...(ratingRange[0] !== 0 && { rating_min: ratingRange[0].toString() }),
        ...(ratingRange[1] !== 10 && { rating_max: ratingRange[1].toString() }),
        sort_by: sortBy
      })

      const response = await fetch(`/api/search?${params}`)
      const data: SearchResponse = await response.json()

      if (data.success) {
        if (page === 1) {
          setResults(data.data.results)
        } else {
          setResults(prev => [...prev, ...data.data.results])
        }
        setTotalResults(data.data.total_results)
        setTotalPages(data.data.total_pages)
        setCurrentPage(page)
      }
    } catch (error) {
      console.error('Search failed:', error)
    } finally {
      setLoading(false)
    }
  }, [searchQuery, selectedType, selectedGenre, yearRange, ratingRange, sortBy])

  useEffect(() => {
    if (searchQuery) {
      searchContent(1)
    }
  }, [searchContent, searchQuery])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`)
      searchContent(1)
    }
  }

  const loadMore = () => {
    if (currentPage < totalPages) {
      searchContent(currentPage + 1)
    }
  }

  const resetFilters = () => {
    setSelectedType('all')
    setSelectedGenre('all')
    setYearRange([1900, new Date().getFullYear()])
    setRatingRange([0, 10])
    setSortBy('popularity.desc')
  }

  const getImageUrl = (path: string | undefined) => {
    if (!path) return null
    return `https://image.tmdb.org/t/p/w500${path}`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/90 to-slate-950">
      <div className="container-mobile mx-auto py-6 sm:py-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-900/20 to-slate-900/40 backdrop-blur-sm border border-white/10 p-8 sm:p-12 mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5" />
            <div className="relative z-10">
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 sm:mb-6 bg-gradient-to-r from-white via-purple-200 to-white bg-clip-text text-transparent">
                Discover Content
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-gray-300/90 mb-6 sm:mb-8 max-w-2xl mx-auto leading-relaxed">
                Search through millions of movies, TV shows, and discover your next favorite story
              </p>

              {/* Search Bar */}
              <form onSubmit={handleSearch} className="relative w-full max-w-3xl mx-auto mb-6 sm:mb-8">
                <div className="relative group">
                  <Search className="absolute left-5 sm:left-6 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-purple-400 w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-200" />
                  <Input
                    type="text"
                    placeholder="Search movies, TV shows, actors..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-14 sm:pl-16 pr-6 py-4 sm:py-5 text-base sm:text-lg bg-black/30 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-400 focus:bg-black/40 rounded-2xl btn-touch transition-all duration-200 shadow-lg focus:shadow-purple-500/10"
                  />
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 opacity-0 group-focus-within:opacity-100 transition-opacity duration-200 -z-10" />
                </div>
              </form>

              {/* Smart Search Widget */}
              <div className="max-w-3xl mx-auto mb-6">
                <SmartSearchWidget 
                  onSearch={(query) => {
                    setSearchQuery(query)
                    router.push(`?q=${encodeURIComponent(query)}`)
                  }}
                  currentQuery={searchQuery}
                />
              </div>
            </div>
          </div>

          {/* Control Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-6 sm:mb-8">
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="border-white/20 bg-black/20 backdrop-blur-sm text-white hover:bg-black/30 hover:border-purple-400 btn-touch transition-all duration-200"
            >
              <SlidersHorizontal className="w-4 h-4 mr-2" />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </Button>
            
            {/* View Mode Toggle */}
            <div className="flex border border-white/20 bg-black/20 backdrop-blur-sm rounded-xl overflow-hidden">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className={`rounded-none border-0 px-4 py-2 transition-all duration-200 ${
                  viewMode === 'grid' 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' 
                    : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Grid className="w-4 h-4 mr-2 sm:mr-0" />
                <span className="sm:hidden">Grid</span>
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className={`rounded-none border-0 px-4 py-2 border-l border-white/20 transition-all duration-200 ${
                  viewMode === 'list' 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' 
                    : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <List className="w-4 h-4 mr-2 sm:mr-0" />
                <span className="sm:hidden">List</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <Card className="bg-gradient-to-br from-black/30 to-purple-900/20 border-white/20 backdrop-blur-xl mb-8 sm:mb-12 shadow-2xl shadow-purple-500/5">
            <CardContent className="p-6 sm:p-8">
              <div className="space-y-6 sm:space-y-8">
                {/* Content Type */}
                <div>
                  <label className="text-white font-semibold mb-4 block text-base sm:text-lg">Content Type</label>
                  <Tabs value={selectedType} onValueChange={(value) => setSelectedType(value as 'all' | 'movie' | 'tv' | 'person')}>
                    <TabsList className="grid w-full grid-cols-4 bg-black/40 border border-white/10 h-auto p-1 rounded-xl">
                      <TabsTrigger value="all" className="text-sm py-3 px-4 btn-touch rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white transition-all duration-200">All</TabsTrigger>
                      <TabsTrigger value="movie" className="text-sm py-3 px-4 btn-touch rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white transition-all duration-200">Movies</TabsTrigger>
                      <TabsTrigger value="tv" className="text-sm py-3 px-4 btn-touch rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white transition-all duration-200">TV</TabsTrigger>
                      <TabsTrigger value="person" className="text-sm py-3 px-4 btn-touch rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white transition-all duration-200">People</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {/* Secondary Filters Row */}
                {selectedType !== 'person' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {/* Genre */}
                    <div>
                      <label className="text-white font-medium mb-2 block text-sm sm:text-base">Genre</label>
                      <Select value={selectedGenre} onValueChange={setSelectedGenre}>
                        <SelectTrigger className="bg-black/20 border-white/20 text-white hover:bg-black/30 transition-colors btn-touch w-full">
                          <SelectValue placeholder="All Genres" />
                        </SelectTrigger>
                        <SelectContent className="dropdown-mobile bg-gradient-to-br from-slate-900/95 via-purple-900/90 to-slate-900/95 backdrop-blur-xl border-purple-500/20 shadow-2xl shadow-purple-500/10">
                          <SelectItem value="all" className="text-white hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-pink-600/20 focus:bg-gradient-to-r focus:from-purple-600/20 focus:to-pink-600/20 border-l-2 border-transparent hover:border-purple-400">All Genres</SelectItem>
                          {genres.map((genre) => (
                            <SelectItem key={genre.id} value={genre.id.toString()} className="text-white hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-pink-600/20 focus:bg-gradient-to-r focus:from-purple-600/20 focus:to-pink-600/20 border-l-2 border-transparent hover:border-purple-400">
                              {genre.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Year Range */}
                    <div>
                      <label className="text-white font-medium mb-2 block text-sm sm:text-base">
                        Year Range: {yearRange[0]} - {yearRange[1]}
                      </label>
                      <Slider
                        value={yearRange}
                        onValueChange={setYearRange}
                        min={1900}
                        max={new Date().getFullYear()}
                        step={1}
                        className="mt-2"
                      />
                    </div>

                    {/* Rating Range */}
                    <div>
                      <label className="text-white font-medium mb-2 block text-sm sm:text-base">
                        Rating: {ratingRange[0]} - {ratingRange[1]}
                      </label>
                      <Slider
                        value={ratingRange}
                        onValueChange={setRatingRange}
                        min={0}
                        max={10}
                        step={0.1}
                        className="mt-2"
                      />
                    </div>
                  </div>
                )}

                <Separator className="my-4 bg-white/20" />

                {/* Sort and Reset Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                  {/* Sort By */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <label className="text-white font-medium text-sm sm:text-base">Sort by:</label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-full sm:w-40 bg-black/20 border-white/20 text-white btn-touch">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dropdown-mobile">
                        {sortOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Reset Filters */}
                  <Button variant="outline" onClick={resetFilters} className="border-white/20 text-white hover:bg-white/10 btn-touch w-full sm:w-auto">
                    Reset Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Results */}
        {searchQuery && (
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h2 className="text-lg sm:text-2xl font-bold text-white leading-tight">
                {loading && currentPage === 1 ? 'Searching...' : (
                  <>
                    <span className="block sm:inline">{totalResults.toLocaleString()} results</span>
                    <span className="block sm:inline text-sm sm:text-2xl text-gray-300 sm:text-white"> for &ldquo;{searchQuery}&rdquo;</span>
                  </>
                )}
              </h2>
            </div>

            {/* Results Grid/List */}
            <div className={viewMode === 'grid' 
              ? "grid-mobile-1 gap-4" 
              : "space-y-3 sm:space-y-4"
            }>
              {results.map((item, index) => (
                <Link 
                  key={`${item.id}-${index}`}
                  href={item.media_type === 'person' ? `/people/${item.id}` : item.media_type === 'tv' ? `/tv/${item.id}` : `/movies/${item.id}`}
                  className="block"
                >
                  <Card className="bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group cursor-pointer p-0 py-0">
                    {viewMode === 'grid' ? (
                    /* Grid View */
                    <>
                      <div className="aspect-[2/3] relative overflow-hidden rounded-t-lg">
                        {(item.poster_path || item.profile_path) ? (
                          <Image
                            src={getImageUrl(item.poster_path || item.profile_path) || '/placeholder-poster.jpg'}
                            alt={item.title || item.name || 'Unknown'}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            fill
                            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                            {item.media_type === 'person' ? (
                              <Users className="w-12 h-12 sm:w-16 sm:h-16 text-white/50" />
                            ) : item.media_type === 'tv' ? (
                              <Tv className="w-12 h-12 sm:w-16 sm:h-16 text-white/50" />
                            ) : (
                              <Film className="w-12 h-12 sm:w-16 sm:h-16 text-white/50" />
                            )}
                          </div>
                        )}
                      </div>
                      <CardContent className="p-2 sm:p-3 flex-grow flex flex-col">
                        <h3 className="font-semibold text-white mb-1 line-clamp-2 text-xs sm:text-sm leading-tight min-h-[2.5rem] flex items-center">
                          {item.title || item.name}
                        </h3>
                        <div className="flex items-center justify-between mb-1 gap-1 mt-auto pt-2">
                          <Badge variant="secondary" className="bg-purple-500/20 text-purple-300 capitalize text-xs px-1.5 py-0.5">
                            {item.media_type}
                          </Badge>
                          {item.vote_average && item.media_type !== 'person' && (
                            <div className="flex items-center text-yellow-400">
                              <Star className="w-3 h-3 sm:w-4 sm:h-4 fill-current mr-1" />
                              <span className="text-xs sm:text-sm">{item.vote_average.toFixed(1)}</span>
                            </div>
                          )}
                        </div>
                        {item.media_type !== 'person' && (
                          <p className="text-xs sm:text-sm text-gray-400 truncate">
                            {item.release_date || item.first_air_date 
                              ? new Date(item.release_date || item.first_air_date || '').getFullYear()
                              : 'TBA'
                            }
                          </p>
                        )}
                        {item.media_type === 'person' && item.known_for_department && (
                          <p className="text-xs sm:text-sm text-gray-400 truncate">{item.known_for_department}</p>
                        )}
                      </CardContent>
                    </>
                  ) : (
                    /* List View */
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex gap-3 sm:gap-4">
                        <div className="w-16 h-24 sm:w-20 sm:h-28 flex-shrink-0 relative overflow-hidden rounded">
                          {(item.poster_path || item.profile_path) ? (
                            <Image
                              src={getImageUrl(item.poster_path || item.profile_path) || '/placeholder-poster.jpg'}
                              alt={item.title || item.name || 'Unknown'}
                              className="w-full h-full object-cover"
                              width={80}
                              height={112}
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                              {item.media_type === 'person' ? (
                                <Users className="w-6 h-6 sm:w-8 sm:h-8 text-white/50" />
                              ) : item.media_type === 'tv' ? (
                                <Tv className="w-6 h-6 sm:w-8 sm:h-8 text-white/50" />
                              ) : (
                                <Film className="w-6 h-6 sm:w-8 sm:h-8 text-white/50" />
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-2 gap-1 sm:gap-4">
                            <h3 className="font-semibold text-white text-sm sm:text-lg leading-tight line-clamp-2 sm:line-clamp-1 sm:truncate">
                              {item.title || item.name}
                            </h3>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Badge variant="secondary" className="bg-purple-500/20 text-purple-300 capitalize text-xs px-1.5 py-0.5 sm:text-sm sm:px-2 sm:py-1">
                                {item.media_type}
                              </Badge>
                              {item.vote_average && item.media_type !== 'person' && (
                                <div className="flex items-center text-yellow-400">
                                  <Star className="w-3 h-3 sm:w-4 sm:h-4 fill-current mr-1" />
                                  <span className="text-xs sm:text-sm">{item.vote_average.toFixed(1)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          {item.media_type !== 'person' && (
                            <p className="text-xs sm:text-sm text-gray-400 mb-1 sm:mb-2">
                              {item.release_date || item.first_air_date 
                                ? new Date(item.release_date || item.first_air_date || '').getFullYear()
                                : 'TBA'
                              }
                            </p>
                          )}
                          {item.media_type === 'person' && item.known_for_department && (
                            <p className="text-xs sm:text-sm text-gray-400 mb-1 sm:mb-2">{item.known_for_department}</p>
                          )}
                          {item.overview && (
                            <p className="text-xs sm:text-sm text-gray-300 line-clamp-2 sm:line-clamp-2 leading-relaxed">{item.overview}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  )}
                  </Card>
                </Link>
              ))}
            </div>

            {/* Load More */}
            {results.length > 0 && currentPage < totalPages && (
              <div className="text-center mt-6 sm:mt-8">
                <Button
                  onClick={loadMore}
                  disabled={loading}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 btn-touch w-full sm:w-auto px-8 py-3"
                >
                  {loading ? 'Loading...' : 'Load More Results'}
                </Button>
                <p className="text-gray-400 text-sm mt-2 sm:mt-3">
                  Showing {results.length} of {totalResults.toLocaleString()} results
                </p>
              </div>
            )}

            {/* No Results */}
            {!loading && results.length === 0 && searchQuery && (
              <div className="text-center py-8 sm:py-12 px-4">
                <div className="max-w-md mx-auto">
                  <Search className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-3 sm:mb-4" />
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No results found</h3>
                  <p className="text-sm sm:text-base text-gray-400 mb-4 sm:mb-6 leading-relaxed">
                    Try adjusting your search terms or filters to find what you&apos;re looking for.
                  </p>
                  <Button onClick={resetFilters} variant="outline" className="border-white/20 text-white hover:bg-white/10 btn-touch w-full sm:w-auto">
                    Clear All Filters
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Initial State */}
        {!searchQuery && (
          <div className="text-center py-12 sm:py-16 px-4">
            <Search className="w-16 h-16 sm:w-24 sm:h-24 text-gray-400 mx-auto mb-4 sm:mb-6" />
            <h3 className="text-xl sm:text-2xl font-semibold text-white mb-3 sm:mb-4">Start your search</h3>
            <p className="text-sm sm:text-base text-gray-400 max-w-2xl mx-auto leading-relaxed">
              Enter a movie title, TV show, actor name, or any keyword above to discover amazing content from our extensive database.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

// Loading component for Suspense fallback
function SearchPageLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-white">Loading search...</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Main component with Suspense boundary
export default function SearchPage() {
  return (
    <Suspense fallback={<SearchPageLoading />}>
      <SearchPageContent />
    </Suspense>
  )
}