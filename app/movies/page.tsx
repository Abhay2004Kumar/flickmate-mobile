'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Grid, List, Star, Film } from 'lucide-react'
import { useIsMobile } from '@/hooks/use-mobile'

interface Movie {
  tmdbId: number
  title: string
  originalTitle: string
  overview: string
  releaseDate: string | null
  posterPath: string
  backdropPath: string
  genreIds: number[]
  languages: string[]
  countries: string[]
  averageRating: number
  totalRatings: number
  popularity: number
  posterUrl: string
  backdropUrl: string
  adult: boolean
  runtime?: number
}



interface SearchResultItem {
  id: number
  tmdbId?: number
  title?: string
  originalTitle?: string
  overview?: string
  release_date?: string
  poster_path?: string
  backdrop_path?: string
  genre_ids?: number[]
  vote_average?: number
  vote_count?: number
  popularity?: number
  posterUrl?: string
  backdropUrl?: string
  adult?: boolean
  media_type?: string
}

const categories = [
  { id: 'popular', name: 'Popular' },
  { id: 'now_playing', name: 'Now Playing' },
  { id: 'upcoming', name: 'Upcoming' },
  { id: 'top_rated', name: 'Top Rated' }
]

export default function MoviesPage() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedCategory, setSelectedCategory] = useState('popular')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [isSearchMode, setIsSearchMode] = useState(false)
  const currentSearchQueryRef = useRef('')
  const isMobile = useIsMobile()

  // Auto-scroll to top on page change for better mobile UX
  useEffect(() => {
    if (isMobile && currentPage > 1) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [currentPage, isMobile])

  const searchMovies = useCallback(async (query: string, page: number = 1) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/search?query=${encodeURIComponent(query)}&type=movie&page=${page}`)
      const data = await response.json()

      if (data.success && data.data.results) {
        // Transform search results to match Movie interface
        const transformedMovies = data.data.results
          .filter((item: SearchResultItem) => item.media_type === 'movie' || !item.media_type)
          .map((movie: SearchResultItem) => ({
            tmdbId: movie.id || movie.tmdbId,
            title: movie.title || '',
            originalTitle: movie.originalTitle || movie.title || '',
            overview: movie.overview || '',
            releaseDate: movie.release_date || null,
            posterPath: movie.poster_path,
            backdropPath: movie.backdrop_path,
            genreIds: movie.genre_ids || [],
            languages: [],
            countries: [],
            averageRating: movie.vote_average || 0,
            totalRatings: movie.vote_count || 0,
            popularity: movie.popularity || 0,
            posterUrl: movie.posterUrl || (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : ''),
            backdropUrl: movie.backdropUrl || (movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : ''),
            adult: movie.adult || false
          }))

        setMovies(transformedMovies)
        setTotalPages(data.data.total_pages || 1)
        setIsSearchMode(true)
      } else {
        console.error('Search failed:', data.error || 'No results found')
        setMovies([])
        setTotalPages(1)
        setIsSearchMode(true)
      }
    } catch (error) {
      console.error('Search error:', error)
      setMovies([])
      setTotalPages(1)
      setIsSearchMode(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchMovies = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/movies?category=${selectedCategory}&page=${currentPage}`)
      const data = await response.json()

      if (data.success) {
        setMovies(data.data.movies)
        setTotalPages(data.data.totalPages)
        setIsSearchMode(false)
      } else {
        console.error('Failed to fetch movies:', data.error)
      }
    } catch (error) {
      console.error('Error fetching movies:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedCategory, currentPage])



  // Main effect to load data based on current state
  useEffect(() => {
    if (isSearchMode && currentSearchQueryRef.current) {
      // Don't re-search on every query change, only on page change
      // The initial search is handled by handleSearch function
      if (currentPage > 1) {
        searchMovies(currentSearchQueryRef.current, currentPage)
      }
    } else if (!isSearchMode) {
      fetchMovies()
    }
  }, [fetchMovies, searchMovies, currentPage, isSearchMode])

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      clearSearch()
      return
    }

    currentSearchQueryRef.current = searchQuery
    setCurrentPage(1)
    setIsSearchMode(true)
    await searchMovies(searchQuery, 1)
  }

  const clearSearch = () => {
    setSearchQuery('')
    setIsSearchMode(false)
    setCurrentPage(1)
    currentSearchQueryRef.current = ''
    // The useEffect will handle fetching movies when isSearchMode becomes false
  }



  const getImageUrl = (path: string, size = 'w500') => {
    return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
  }

  const formatYear = (dateString: string | null) => {
    if (!dateString) return 'TBA'
    return new Date(dateString).getFullYear()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/90 to-slate-950 text-white">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-7xl mx-auto">
          {/* Professional Controls Section */}
          <div className="flex flex-col gap-6 mb-8">
            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-4">
              <div className="flex-1">
                <h2 className="text-2xl md:text-3xl font-bold mb-2 text-white">
                  {isSearchMode ? 'Search Results' : categories.find(c => c.id === selectedCategory)?.name || 'Movies'}
                </h2>
                <p className="text-gray-400 text-sm md:text-base">
                  {isSearchMode 
                    ? `Showing results for "${searchQuery}"` 
                    : 'Browse our curated collection of movies'
                  }
                </p>
              </div>
              
              <div className="flex items-center gap-3">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className={`${viewMode === 'grid' 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0' 
                    : 'border border-white/20 text-white hover:bg-white/10'
                  } px-4 py-2 rounded-lg transition-all duration-200`}
                >
                  <Grid className="w-4 h-4" />
                  <span className="ml-2">Grid</span>
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className={`${viewMode === 'list' 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0' 
                    : 'border border-white/20 text-white hover:bg-white/10'
                  } px-4 py-2 rounded-lg transition-all duration-200`}
                >
                  <List className="w-4 h-4" />
                  <span className="ml-2">List</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Professional Search and Filters */}
          <div className="bg-gradient-to-r from-black/40 via-purple-900/20 to-black/40 backdrop-blur-lg rounded-2xl p-6 mb-8 border border-white/10 shadow-2xl">
            {isSearchMode && (
              <div className="mb-6 p-4 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-400/30 rounded-xl">
                <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-purple-400" />
                    <span className="text-sm text-purple-300 flex-1">
                      Searching for: <span className="font-semibold text-white">&ldquo;{searchQuery}&rdquo;</span>
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearSearch}
                    className="text-purple-300 hover:text-white hover:bg-purple-500/20 px-4 py-2 rounded-lg transition-all duration-200"
                  >
                    Clear Search
                  </Button>
                </div>
              </div>
            )}
            
            <div className="space-y-4 md:space-y-0 md:grid md:grid-cols-3 md:gap-4">
              <div className="md:col-span-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Search movies..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400 text-base btn-touch h-11 flex-1"
                  />
                  <Button 
                    onClick={handleSearch} 
                    size="icon" 
                    className="btn-touch h-11 w-11 flex-shrink-0"
                  >
                    <Search className="w-4 h-4" />
                  </Button>
                  {searchQuery && (
                    <Button 
                      onClick={clearSearch} 
                      variant="outline" 
                      size="icon"
                      className="border-white/20 hover:bg-white/5 btn-touch h-11 w-11 flex-shrink-0"
                    >
                      ×
                    </Button>
                  )}
                </div>
              </div>
              
              <div className="w-full">
                <Select 
                  value={selectedCategory} 
                  onValueChange={(value) => {
                    setSelectedCategory(value)
                    setCurrentPage(1)
                    if (isSearchMode) {
                      clearSearch()
                    }
                  }}
                  disabled={isSearchMode}
                >
                  <SelectTrigger className={`bg-white/5 border-white/20 text-white h-11 btn-touch ${isSearchMode ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className={viewMode === 'grid' ? 'grid-mobile-1' : 'space-y-3 xs:space-y-4'}>
              {[...Array(isMobile ? 6 : 8)].map((_, i) => (
                <Card key={i} className="bg-black/20 border-white/10 animate-pulse">
                  {viewMode === 'grid' ? (
                    <>
                      <Skeleton className="aspect-[2/3] w-full bg-white/10 rounded-t-lg" />
                      <CardContent className="p-2 xs:p-3 sm:p-4">
                        <Skeleton className="h-3 xs:h-4 w-3/4 mb-1 xs:mb-2 bg-white/10" />
                        <Skeleton className="h-2 xs:h-3 w-1/2 mb-2 xs:mb-3 bg-white/10" />
                        <Skeleton className="h-2 xs:h-3 w-full mb-1 bg-white/10" />
                        <Skeleton className="h-2 xs:h-3 w-2/3 bg-white/10" />
                      </CardContent>
                    </>
                  ) : (
                    <div className="flex gap-3 xs:gap-4 p-3 xs:p-4">
                      <Skeleton className="w-16 h-24 xs:w-18 xs:h-27 sm:w-20 sm:h-30 bg-white/10 rounded-lg flex-shrink-0" />
                      <div className="flex-1">
                        <Skeleton className="h-4 xs:h-5 w-3/4 mb-2 bg-white/10" />
                        <Skeleton className="h-3 xs:h-4 w-1/2 mb-2 bg-white/10" />
                        <Skeleton className="h-3 w-full mb-1 bg-white/10" />
                        <Skeleton className="h-3 w-4/5 bg-white/10" />
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {/* Movies Grid/List */}
          {!loading && movies.length > 0 && (
            <div className={viewMode === 'grid' ? 'grid-mobile-1' : 'space-y-3 xs:space-y-4'}>
              {movies.map((movie) => (
                <Card key={movie.tmdbId} className={`bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group mobile-card-hover ${viewMode === 'list' ? 'p-0' : 'p-0'}`}>
                  {viewMode === 'grid' ? (
                    <>
                      <Link href={`/movies/${movie.tmdbId}`} className="block">
                        <div className="aspect-[2/3] relative overflow-hidden rounded-t-lg">
                          {movie.posterPath ? (
                            <Image
                              src={getImageUrl(movie.posterPath) || ''}
                              alt={movie.title}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                              sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 16vw"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                              <Film className="w-12 h-12 xs:w-16 xs:h-16 text-white/50" />
                            </div>
                          )}
                        </div>
                      </Link>
                      
                      <CardContent className="p-2 xs:p-3 sm:p-4">
                        <Link href={`/movies/${movie.tmdbId}`}>
                          <h3 className="font-semibold text-white mb-1 xs:mb-2 line-clamp-2 hover:text-purple-300 transition-colors text-xs xs:text-sm sm:text-base leading-tight">
                            {movie.title}
                          </h3>
                        </Link>
                        
                        <div className="flex items-center gap-1 xs:gap-2 mb-2 xs:mb-3">
                          <div className="flex items-center gap-0.5 xs:gap-1">
                            <Star className="w-3 h-3 xs:w-4 xs:h-4 text-yellow-400 fill-yellow-400" />
                            <span className="text-xs xs:text-sm text-gray-300">
                              {movie.averageRating.toFixed(1)}
                            </span>
                          </div>
                          <span className="text-xs xs:text-sm text-gray-400">
                            {formatYear(movie.releaseDate)}
                          </span>
                        </div>

                        <p className="text-xs xs:text-sm text-gray-400 line-clamp-2 xs:line-clamp-3 leading-relaxed">
                          {movie.overview}
                        </p>
                      </CardContent>
                    </>
                  ) : (
                    <div className="flex gap-3 xs:gap-4 sm:gap-5 p-3 xs:p-4 sm:p-5">
                      <Link href={`/movies/${movie.tmdbId}`} className="flex-shrink-0">
                        <div className="w-16 h-24 xs:w-18 xs:h-27 sm:w-20 sm:h-30 overflow-hidden rounded-lg relative shadow-lg">
                          {movie.posterPath ? (
                            <Image
                              src={getImageUrl(movie.posterPath, 'w200') || ''}
                              alt={movie.title}
                              fill
                              className="object-cover hover:scale-105 transition-transform duration-300"
                              sizes="80px"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                              <Film className="w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 text-white/50" />
                            </div>
                          )}
                        </div>
                      </Link>
                      
                      <div className="flex-1 min-w-0 py-1">
                        <Link href={`/movies/${movie.tmdbId}`}>
                          <h3 className="font-semibold text-white mb-1 xs:mb-2 hover:text-purple-300 transition-colors text-sm xs:text-base sm:text-lg line-clamp-2 leading-tight">
                            {movie.title}
                          </h3>
                        </Link>
                        
                        <div className="flex items-center gap-3 xs:gap-4 mb-2 xs:mb-3">
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 xs:w-4 xs:h-4 text-yellow-400 fill-yellow-400" />
                            <span className="text-xs xs:text-sm text-gray-300 font-medium">
                              {movie.averageRating.toFixed(1)}
                            </span>
                          </div>
                          <span className="text-xs xs:text-sm text-gray-400">
                            {formatYear(movie.releaseDate)}
                          </span>
                        </div>

                        <p className="text-xs xs:text-sm sm:text-base text-gray-400 line-clamp-2 xs:line-clamp-3 leading-relaxed">
                          {movie.overview}
                        </p>
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && movies.length === 0 && (
            <div className="text-center py-12 xs:py-16 px-4">
              <Film className="w-16 h-16 xs:w-20 xs:h-20 sm:w-24 sm:h-24 text-gray-400 mx-auto mb-4 xs:mb-6" />
              <h3 className="text-lg xs:text-xl sm:text-2xl font-semibold text-white mb-3 xs:mb-4">No movies found</h3>
              <p className="text-gray-400 text-sm xs:text-base max-w-sm xs:max-w-md mx-auto leading-relaxed">
                {searchQuery 
                  ? "Try adjusting your search query or browse our categories instead."
                  : "No movies available in this category at the moment."}
              </p>
              {searchQuery && (
                <Button
                  onClick={clearSearch}
                  className="mt-4 xs:mt-6 btn-touch"
                  variant="outline"
                >
                  Browse Categories
                </Button>
              )}
            </div>
          )}

          {/* Pagination */}
          {!loading && movies.length > 0 && totalPages > 1 && (
            <div className="flex flex-col items-center gap-4 xs:gap-5 mt-8 xs:mt-10 sm:mt-12">
              
              {/* Desktop pagination */}
              <div className="hidden sm:flex flex-col items-center gap-4">
                <div className="text-sm text-gray-400">
                  Page {currentPage} of {totalPages}
                </div>
                
                <div className="flex justify-center items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="border-white/20 hover:bg-white/5"
                  >
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-2">
                    {(() => {
                      const pages = [];
                      const maxVisiblePages = 5;
                      
                      // Calculate start and end page numbers
                      let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
                      const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
                      
                      // Adjust start page if we're near the end
                      if (endPage - startPage + 1 < maxVisiblePages) {
                        startPage = Math.max(1, endPage - maxVisiblePages + 1);
                      }
                      
                      // First page + ellipsis
                      if (startPage > 1) {
                        pages.push(
                          <Button
                            key={1}
                            variant="outline"
                            onClick={() => setCurrentPage(1)}
                            className="w-11 h-11 border-white/20 hover:bg-white/5 btn-touch"
                          >
                            1
                          </Button>
                        );
                        if (startPage > 2) {
                          pages.push(
                            <span key="ellipsis1" className="text-gray-400 px-2">...</span>
                          );
                        }
                      }
                      
                      // Main page numbers
                      for (let i = startPage; i <= endPage; i++) {
                        pages.push(
                          <Button
                            key={i}
                            variant={currentPage === i ? "default" : "outline"}
                            onClick={() => setCurrentPage(i)}
                            className="w-11 h-11 border-white/20 hover:bg-white/5 btn-touch"
                          >
                            {i}
                          </Button>
                        );
                      }
                      
                      // Ellipsis + last page
                      if (endPage < totalPages) {
                        if (endPage < totalPages - 1) {
                          pages.push(
                            <span key="ellipsis2" className="text-gray-400 px-2">...</span>
                          );
                        }
                        pages.push(
                          <Button
                            key={totalPages}
                            variant="outline"
                            onClick={() => setCurrentPage(totalPages)}
                            className="w-11 h-11 border-white/20 hover:bg-white/5 btn-touch"
                          >
                            {totalPages}
                          </Button>
                        );
                      }
                      
                      return pages;
                    })()}
                  </div>
                  
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="border-white/20 hover:bg-white/5"
                  >
                    Next
                  </Button>
                </div>
              </div>

              {/* Mobile pagination - simple and professional */}
              <div className="flex sm:hidden justify-center items-center gap-4 w-full">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="bg-gray-800/50 border-gray-600/50 text-white hover:bg-gray-700/50 disabled:bg-gray-800/30 disabled:text-gray-500 disabled:cursor-not-allowed btn-touch px-6 py-2 rounded-lg"
                >
                  Previous
                </Button>
                
                <div className="bg-gray-800/60 rounded-lg px-4 py-2 min-w-[100px] text-center">
                  <span className="text-sm text-white font-medium">
                    Page {currentPage} of
                  </span>
                  <br />
                  <span className="text-sm text-white font-medium">
                    {totalPages}
                  </span>
                </div>
                
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="bg-gray-800/50 border-gray-600/50 text-white hover:bg-gray-700/50 disabled:bg-gray-800/30 disabled:text-gray-500 disabled:cursor-not-allowed btn-touch px-6 py-2 rounded-lg"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}