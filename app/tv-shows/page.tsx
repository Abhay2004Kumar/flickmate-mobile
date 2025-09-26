'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Grid, List, Star, Tv, Plus, Check } from 'lucide-react'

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
  const { data: session } = useSession()
  const [tvShows, setTvShows] = useState<TVShow[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedCategory, setSelectedCategory] = useState('popular')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [watchlist, setWatchlist] = useState<number[]>([])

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

  const addToWatchlist = async (tvShow: TVShow) => {
    try {
      const response = await fetch('/api/watchlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: tvShow.tmdbId,
          title: tvShow.name,
          poster_path: tvShow.posterPath,
          backdrop_path: tvShow.backdropPath,
          overview: tvShow.overview,
          media_type: 'tv',
          first_air_date: tvShow.firstAirDate,
          vote_average: tvShow.averageRating,
          genre_ids: tvShow.genreIds,
          priority: 'medium'
        })
      })

      const data = await response.json()
      if (data.success) {
        setWatchlist(prev => [...prev, tvShow.tmdbId])
      }
    } catch (error) {
      console.error('Failed to add to watchlist:', error)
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
      <div className="min-h-screen bg-black text-white">
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-4xl font-bold">TV Shows</h1>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <Card key={i} className="bg-gray-900 border-gray-800">
                <CardContent className="p-0">
                  <Skeleton className="w-full aspect-[2/3] bg-gray-800" />
                </CardContent>
                <CardFooter className="p-4">
                  <Skeleton className="h-4 w-full bg-gray-800" />
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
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
                className="bg-gray-900 border-gray-800 text-white w-64"
              />
              <Button onClick={handleSearch} size="icon" variant="ghost">
                <Search className="w-4 h-4" />
              </Button>
            </div>

            {/* Category Filter */}
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-40 bg-gray-900 border-gray-800 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-800">
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id} className="text-white">
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-gray-900 rounded-md p-1">
              <Button
                size="sm"
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                onClick={() => setViewMode('grid')}
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* TV Shows Grid/List */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 mb-8">
            {filteredTVShows.map((tvShow) => (
              <Card key={tvShow.tmdbId} className="bg-gray-900 border-gray-800 hover:border-gray-700 transition-colors group" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                <CardContent className="p-0 relative" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                  <Link href={`/tv/${tvShow.tmdbId}`}>
                    <div className="relative aspect-[2/3] overflow-hidden rounded-t-lg" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                      {tvShow.posterUrl ? (
                        <Image
                          src={tvShow.posterUrl}
                          alt={tvShow.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                          <Tv className="w-12 h-12 text-gray-600" />
                        </div>
                      )}
                      
                      {/* Rating Badge */}
                      <div className="absolute top-2 right-2">
                        <Badge variant="secondary" className="bg-black/70 text-white border-none">
                          <Star className="w-3 h-3 mr-1 fill-yellow-400 text-yellow-400" />
                          {tvShow.averageRating.toFixed(1)}
                        </Badge>
                      </div>

                      {/* Watchlist Button */}
                      {session && (
                        <div className="absolute bottom-2 right-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={(e) => {
                              e.preventDefault()
                              addToWatchlist(tvShow)
                            }}
                            className="bg-black/70 hover:bg-black/90 border-none"
                            disabled={watchlist.includes(tvShow.tmdbId)}
                          >
                            {watchlist.includes(tvShow.tmdbId) ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <Plus className="w-3 h-3" />
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  </Link>
                </CardContent>
                <CardFooter className="p-4">
                  <div className="w-full">
                    <Link href={`/tv/${tvShow.tmdbId}`}>
                      <h3 className="font-semibold text-sm mb-2 line-clamp-2 hover:text-gray-300 transition-colors">
                        {tvShow.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-gray-400">
                      {formatDate(tvShow.firstAirDate)}
                    </p>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-4 mb-8">
            {filteredTVShows.map((tvShow) => (
              <Card key={tvShow.tmdbId} className="bg-gray-900 border-gray-800 hover:border-gray-700 transition-colors" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                <CardContent className="p-6" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                  <div className="flex gap-4" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                    <Link href={`/tv/${tvShow.tmdbId}`}>
                      <div className="relative w-24 aspect-[2/3] flex-shrink-0 overflow-hidden rounded" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                        {tvShow.posterUrl ? (
                          <Image
                            src={tvShow.posterUrl}
                            alt={tvShow.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                            <Tv className="w-8 h-8 text-gray-600" />
                          </div>
                        )}
                      </div>
                    </Link>
                    
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <Link href={`/tv/${tvShow.tmdbId}`}>
                          <h3 className="text-lg font-semibold hover:text-gray-300 transition-colors">
                            {tvShow.name}
                          </h3>
                        </Link>
                        
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="bg-gray-800">
                            <Star className="w-3 h-3 mr-1 fill-yellow-400 text-yellow-400" />
                            {tvShow.averageRating.toFixed(1)}
                          </Badge>
                          {session && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => addToWatchlist(tvShow)}
                              disabled={watchlist.includes(tvShow.tmdbId)}
                            >
                              {watchlist.includes(tvShow.tmdbId) ? (
                                <>
                                  <Check className="w-3 h-3 mr-1" />
                                  Added
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3 mr-1" />
                                  Watchlist
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-sm text-gray-400 mb-2">
                        First Air Date: {formatDate(tvShow.firstAirDate)}
                      </p>
                      
                      <p className="text-sm text-gray-300 line-clamp-3">
                        {tvShow.overview}
                      </p>
                    </div>
                  </div>
                </CardContent>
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