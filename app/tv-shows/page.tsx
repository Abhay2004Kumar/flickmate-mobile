'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'

import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Grid, List, Star, Tv } from 'lucide-react'

interface TVShow {
  tmdbId: number
  name: string
  originalName: string
  overview: string
  firstAirDate: string | null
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
}

interface SearchResultItem {
  media_type: 'tv' | 'movie'
  id: number
  name?: string
  title?: string
  overview: string
  first_air_date?: string
  release_date?: string
  poster_path: string
  backdrop_path: string
  vote_average: number
}

// interface TVShowsResponse {
//   tvShows: TVShow[]
//   page: number
//   totalPages: number
//   totalResults: number
// }

const categories = [
  { id: 'popular', name: 'Popular' },
  { id: 'airing_today', name: 'Airing Today' },
  { id: 'on_the_air', name: 'On The Air' },
  { id: 'top_rated', name: 'Top Rated' }
]

export default function TVShowsPage() {
  const [tvShows, setTvShows] = useState<TVShow[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedCategory, setSelectedCategory] = useState('popular')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const fetchTVShows = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tv?category=${selectedCategory}&page=${currentPage}`)
      const data = await response.json()

      if (data.success) {
        setTvShows(data.data.tvShows)
        setTotalPages(data.data.totalPages)
      } else {
        console.error('Failed to fetch TV shows:', data.error)
      }
    } catch (error) {
      console.error('Error fetching TV shows:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedCategory, currentPage])

  useEffect(() => {
    fetchTVShows()
  }, [fetchTVShows])

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchTVShows()
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/search?query=${encodeURIComponent(searchQuery)}&type=tv`)
      const data = await response.json()

      if (data.success) {
        setTvShows(data.data.filter((item: SearchResultItem) => item.media_type === 'tv'))
        setCurrentPage(1)
        setTotalPages(1)
      }
    } catch (error) {
      console.error('Search error:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredTVShows = tvShows.filter(show =>
    show.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    show.overview.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'TBA'
    return new Date(dateString).getFullYear().toString()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-flickmate flex items-center justify-center">
        <div className="text-center px-4">
          <div className="relative max-w-md mx-auto">
            <div className="absolute inset-0 bg-flickmate-red/20 rounded-3xl blur-3xl"></div>
            <div className="relative bg-flickmate-secondary border border-flickmate backdrop-blur-xl rounded-3xl p-8 shadow-2xl flat">
              {/* Enhanced Loading spinner */}
              <div className="relative w-20 h-20 mx-auto mb-8">
                <div className="absolute inset-0 border-4 border-flickmate-red/20 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-transparent border-t-flickmate-red border-r-flickmate-red rounded-full animate-spin"></div>
                <div className="absolute inset-2 border-2 border-transparent border-t-flickmate-text-muted rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
              </div>
              
              {/* Loading message */}
              <div className="space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-flickmate">
                  Loading TV Shows
                </h2>
                <p className="text-flickmate-text-secondary text-base sm:text-lg leading-relaxed">
                  Discovering the best TV series and shows just for you. Get ready for your next binge-watch!
                </p>
                
                {/* Enhanced Progress dots */}
                <div className="flex justify-center space-x-3 mt-8">
                  <div className="w-3 h-3 bg-flickmate-red rounded-full animate-pulse shadow-lg" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-3 h-3 bg-flickmate-red rounded-full animate-pulse shadow-lg" style={{ animationDelay: '200ms' }}></div>
                  <div className="w-3 h-3 bg-flickmate-red rounded-full animate-pulse shadow-lg" style={{ animationDelay: '400ms' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-flickmate text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2">TV Shows</h1>
            <p className="text-gray-400">Discover your next binge-worthy series</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Search */}
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search TV shows..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="input-flickmate text-base btn-touch h-11 flex-1"
              />
              <Button onClick={handleSearch} size="icon" className="btn-flickmate-primary btn-touch h-11 w-11 flex-shrink-0">
                <Search className="w-4 h-4" />
              </Button>
            </div>

            {/* Category Filter */}
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="select-flickmate h-11 btn-touch w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className={viewMode === 'grid' 
                  ? 'bg-flickmate-red hover:bg-flickmate-red-hover text-white border-0' 
                  : 'border-flickmate text-flickmate-secondary hover:bg-flickmate-tertiary'
                }
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                className={viewMode === 'list' 
                  ? 'bg-flickmate-red hover:bg-flickmate-red-hover text-white border-0' 
                  : 'border-flickmate text-flickmate-secondary hover:bg-flickmate-tertiary'
                }
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* TV Shows Grid/List */}
        {viewMode === 'grid' ? (
          <div className="grid-mobile-1 mb-8">
            {filteredTVShows.map((tvShow) => (
              <Card key={tvShow.tmdbId} className="bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group mobile-card-hover p-0">
                <Link href={`/tv/${tvShow.tmdbId}`} className="block">
                  <div className="aspect-[2/3] relative overflow-hidden rounded-t-lg">
                    {tvShow.posterUrl ? (
                      <Image
                        src={tvShow.posterUrl}
                        alt={tvShow.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 16vw"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                        <Tv className="w-12 h-12 xs:w-16 xs:h-16 text-white/50" />
                      </div>
                    )}
                    
                    {/* Rating Badge */}
                    <div className="absolute top-2 right-2">
                      <Badge variant="secondary" className="bg-black/70 text-white border-none">
                        <Star className="w-3 h-3 mr-1 fill-yellow-400 text-yellow-400" />
                        {tvShow.averageRating.toFixed(1)}
                      </Badge>
                    </div>
                  </div>
                </Link>
                
                <CardContent className="p-2 xs:p-3 sm:p-4">
                  <Link href={`/tv/${tvShow.tmdbId}`}>
                    <h3 className="font-semibold text-white mb-1 xs:mb-2 line-clamp-2 hover:text-purple-300 transition-colors text-xs xs:text-sm sm:text-base leading-tight">
                      {tvShow.name}
                    </h3>
                  </Link>
                  
                  <div className="flex items-center gap-1 xs:gap-2">
                    <div className="flex items-center gap-0.5 xs:gap-1">
                      <Star className="w-3 h-3 xs:w-4 xs:h-4 text-yellow-400 fill-yellow-400" />
                      <span className="text-xs xs:text-sm text-gray-300">
                        {tvShow.averageRating.toFixed(1)}
                      </span>
                    </div>
                    <span className="text-xs xs:text-sm text-gray-400">
                      {formatDate(tvShow.firstAirDate)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-3 xs:space-y-4 mb-8">
            {filteredTVShows.map((tvShow) => (
              <Card key={tvShow.tmdbId} className="bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group mobile-card-hover">
                <div className="flex gap-3 xs:gap-4 sm:gap-5 p-3 xs:p-4 sm:p-5">
                  <Link href={`/tv/${tvShow.tmdbId}`} className="flex-shrink-0">
                    <div className="w-16 h-24 xs:w-18 xs:h-27 sm:w-20 sm:h-30 overflow-hidden rounded-lg relative shadow-lg">
                      {tvShow.posterUrl ? (
                        <Image
                          src={tvShow.posterUrl}
                          alt={tvShow.name}
                          fill
                          className="object-cover hover:scale-105 transition-transform duration-300"
                          sizes="80px"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                          <Tv className="w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 text-white/50" />
                        </div>
                      )}
                    </div>
                  </Link>
                  
                  <div className="flex-1 min-w-0 py-1">
                    <Link href={`/tv/${tvShow.tmdbId}`}>
                      <h3 className="font-semibold text-white mb-1 xs:mb-2 hover:text-purple-300 transition-colors text-sm xs:text-base sm:text-lg line-clamp-2 leading-tight">
                        {tvShow.name}
                      </h3>
                    </Link>
                    
                    <div className="flex items-center gap-3 xs:gap-4">
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 xs:w-4 xs:h-4 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs xs:text-sm text-gray-300 font-medium">
                          {tvShow.averageRating.toFixed(1)}
                        </span>
                      </div>
                      <span className="text-xs xs:text-sm text-gray-400">
                        {formatDate(tvShow.firstAirDate)}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-4">
            <Button
              variant="outline"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            
            <span className="text-sm text-gray-400">
              Page {currentPage} of {totalPages}
            </span>
            
            <Button
              variant="outline"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredTVShows.length === 0 && (
          <div className="text-center py-12">
            <Tv className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No TV shows found</h3>
            <p className="text-gray-400">
              {searchQuery ? 'Try adjusting your search terms.' : 'No TV shows available at the moment.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}