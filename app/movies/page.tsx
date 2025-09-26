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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      <div className="container-mobile mx-auto py-6 sm:py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-6 mb-6 sm:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Movies
              </h1>
              <p className="text-gray-300 text-sm sm:text-base">Discover amazing movies from around the world</p>
            </div>
            
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="flex-1 sm:flex-initial btn-touch"
              >
                <Grid className="w-4 h-4" />
                <span className="ml-2 sm:hidden">Grid</span>
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="flex-1 sm:flex-initial btn-touch"
              >
                <List className="w-4 h-4" />
                <span className="ml-2 sm:hidden">List</span>
              </Button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="bg-black/20 backdrop-blur-sm rounded-lg p-4 sm:p-6 mb-6 sm:mb-8 border border-white/10">
            {isSearchMode && (
              <div className="mb-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                  <span className="text-sm text-purple-300">
                    Searching for: &ldquo;{searchQuery}&rdquo;
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearSearch}
                    className="text-purple-300 hover:text-white hover:bg-purple-500/20 btn-touch w-full sm:w-auto"
                  >
                    Clear Search
                  </Button>
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Search movies..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="bg-white/5 border-white/20 text-white placeholder:text-gray-400 text-base btn-touch"
                  />
                  <Button onClick={handleSearch} size="icon" className="btn-touch">
                    <Search className="w-4 h-4" />
                  </Button>
                  {searchQuery && (
                    <Button 
                      onClick={clearSearch} 
                      variant="outline" 
                      size="icon"
                      className="border-white/20 hover:bg-white/5"
                    >
                      ×
                    </Button>
                  )}
                </div>
              </div>
              
              <div>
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
                  <SelectTrigger className={`bg-white/5 border-white/20 text-white ${isSearchMode ? 'opacity-50 cursor-not-allowed' : ''}`}>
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
            <div className={viewMode === 'grid' ? 'grid-mobile-1' : 'space-y-4'}>
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="bg-black/20 border-white/10">
                  <Skeleton className="aspect-[2/3] w-full bg-white/10" />
                  <CardContent className="p-3 sm:p-4">
                    <Skeleton className="h-4 w-3/4 mb-2 bg-white/10" />
                    <Skeleton className="h-3 w-1/2 bg-white/10" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Movies Grid/List */}
          {!loading && movies.length > 0 && (
            <div className={viewMode === 'grid' ? 'grid-mobile-1' : 'space-y-4'}>
              {movies.map((movie) => (
                <Card key={movie.tmdbId} className={`bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group ${viewMode === 'list' ? 'p-0' : 'p-0'}`}>
                  {viewMode === 'grid' ? (
                    <>
                      <Link href={`/movies/${movie.tmdbId}`}>
                        <div className="aspect-[2/3] relative overflow-hidden">
                          {movie.posterPath ? (
                            <Image
                              src={getImageUrl(movie.posterPath) || ''}
                              alt={movie.title}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                              <Film className="w-16 h-16 text-white/50" />
                            </div>
                          )}
                        </div>
                      </Link>
                      
                      <CardContent className="p-4">
                        <Link href={`/movies/${movie.tmdbId}`}>
                          <h3 className="font-semibold text-white mb-2 line-clamp-2 hover:text-purple-300 transition-colors">
                            {movie.title}
                          </h3>
                        </Link>
                        
                        <div className="flex items-center gap-2 mb-3">
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            <span className="text-sm text-gray-300">
                              {movie.averageRating.toFixed(1)}
                            </span>
                          </div>
                          <span className="text-sm text-gray-400">
                            {formatYear(movie.releaseDate)}
                          </span>
                        </div>

                        <p className="text-sm text-gray-400 line-clamp-3">
                          {movie.overview}
                        </p>
                      </CardContent>
                    </>
                  ) : (
                    <div className="flex gap-3 sm:gap-4 p-3 sm:p-4">
                      <Link href={`/movies/${movie.tmdbId}`}>
                        <div className="w-16 h-24 sm:w-20 sm:h-28 flex-shrink-0 overflow-hidden rounded relative">
                          {movie.posterPath ? (
                            <Image
                              src={getImageUrl(movie.posterPath, 'w200') || ''}
                              alt={movie.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                              <Film className="w-6 h-6 sm:w-8 sm:h-8 text-white/50" />
                            </div>
                          )}
                        </div>
                      </Link>
                      
                      <div className="flex-1 min-w-0">
                        <Link href={`/movies/${movie.tmdbId}`}>
                          <h3 className="font-semibold text-white mb-1 sm:mb-2 hover:text-purple-300 transition-colors text-sm sm:text-base line-clamp-2">
                            {movie.title}
                          </h3>
                        </Link>
                        
                        <div className="flex items-center gap-2 sm:gap-4 mb-1 sm:mb-2">
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-400 fill-yellow-400" />
                            <span className="text-xs sm:text-sm text-gray-300">
                              {movie.averageRating.toFixed(1)}
                            </span>
                          </div>
                          <span className="text-xs sm:text-sm text-gray-400">
                            {formatYear(movie.releaseDate)}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-gray-400 line-clamp-2 sm:line-clamp-3">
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
            <div className="text-center py-16">
              <Film className="w-24 h-24 text-gray-400 mx-auto mb-6" />
              <h3 className="text-2xl font-semibold text-white mb-4">No movies found</h3>
              <p className="text-gray-400 max-w-md mx-auto">
                {searchQuery 
                  ? "Try adjusting your search query or browse our categories instead."
                  : "No movies available in this category at the moment."}
              </p>
            </div>
          )}

          {/* Pagination */}
          {!loading && movies.length > 0 && totalPages > 1 && (
            <div className="flex flex-col items-center gap-4 mt-12">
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
                
                <div className="flex items-center gap-1">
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
                          className="w-10 h-10 border-white/20 hover:bg-white/5"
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
                          className="w-10 h-10 border-white/20 hover:bg-white/5"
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
                          className="w-10 h-10 border-white/20 hover:bg-white/5"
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
          )}
        </div>
      </div>
    </div>
  )
}