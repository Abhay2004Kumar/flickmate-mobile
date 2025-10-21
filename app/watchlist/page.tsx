'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Bookmark, 
  Search, 
  Star, 
  Film, 
  Tv, 
  ArrowLeft,
  Heart,
  Play,
  Trash2,
  Grid,
  List,

} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

interface WatchlistItem {
  id: number
  title: string
  name?: string
  poster_path?: string
  backdrop_path?: string
  overview: string
  media_type: 'movie' | 'tv'
  release_date?: string
  first_air_date?: string
  vote_average: number
  genre_ids: number[]
  addedAt: string
  priority: 'low' | 'medium' | 'high'
  watched: boolean
  userRating?: number
}

const genres = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western'
}

export default function WatchlistPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const [filteredWatchlist, setFilteredWatchlist] = useState<WatchlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterPriority, setFilterPriority] = useState('all')
  const [filterWatched, setFilterWatched] = useState('all')
  const [sortBy, setSortBy] = useState('addedAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signup')
      return
    }
    
    if (session) {
      fetchWatchlist()
    }
  }, [session, status, router])

  const applyFiltersAndSearch = useCallback(() => {
    let filtered = [...watchlist]

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(item =>
        (item.title || item.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.overview.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Type filter
    if (filterType !== 'all') {
      filtered = filtered.filter(item => item.media_type === filterType)
    }

    // Priority filter
    if (filterPriority !== 'all') {
      filtered = filtered.filter(item => item.priority === filterPriority)
    }

    // Watched status filter
    if (filterWatched !== 'all') {
      filtered = filtered.filter(item => 
        filterWatched === 'watched' ? item.watched : !item.watched
      )
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: string | number | Date, bValue: string | number | Date
      
      switch (sortBy) {
        case 'title':
          aValue = (a.title || a.name || '').toLowerCase()
          bValue = (b.title || b.name || '').toLowerCase()
          break
        case 'addedAt':
          aValue = new Date(a.addedAt)
          bValue = new Date(b.addedAt)
          break
        case 'rating':
          aValue = a.vote_average
          bValue = b.vote_average
          break
        case 'releaseDate':
          aValue = new Date(a.release_date || a.first_air_date || '1970-01-01')
          bValue = new Date(b.release_date || b.first_air_date || '1970-01-01')
          break
        default:
          return 0
      }

      if (sortOrder === 'desc') {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      } else {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      }
    })

    setFilteredWatchlist(filtered)
  }, [watchlist, searchQuery, filterType, filterPriority, filterWatched, sortBy, sortOrder])

  useEffect(() => {
    applyFiltersAndSearch()
  }, [applyFiltersAndSearch])

  const fetchWatchlist = async () => {
    try {
      const response = await fetch('/api/watchlist')
      const data = await response.json()
      
      if (data.success) {
        // Debug logging to check rating values
        console.log('🔍 Watchlist Debug - Full response:', data.data)
        data.data.forEach((item: WatchlistItem) => {
          console.log(`🔍 Item: ${item.title || item.name} (${item.media_type})`)
          console.log(`   - vote_average: ${item.vote_average} (type: ${typeof item.vote_average})`)
          console.log(`   - Raw data:`, item)
        })
        setWatchlist(data.data)
      } else {
        console.error('Failed to fetch watchlist:', data.error)
        // Start with empty watchlist if API fails
        setWatchlist([])
      }
    } catch (error) {
      console.error('Failed to fetch watchlist:', error)
    } finally {
      setLoading(false)
    }
  }

  const removeFromWatchlist = async (item: WatchlistItem) => {
    try {
      // Use the correct parameter based on media type
      const queryParam = item.media_type === 'movie' ? `movieId=${item.id}` : `tvShowId=${item.id}`
      const response = await fetch(`/api/watchlist?${queryParam}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setWatchlist(prev => prev.filter(watchlistItem => watchlistItem.id !== item.id))
      } else {
        throw new Error(data.error || 'Failed to remove from watchlist')
      }
    } catch (error) {
      console.error('Failed to remove from watchlist:', error)
      alert('Failed to remove from watchlist. Please try again.')
    }
  }

  const toggleWatched = async (itemId: number) => {
    try {
      const currentItem = watchlist.find(item => item.id === itemId)
      if (!currentItem) return

      const response = await fetch(`/api/watchlist/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          watched: !currentItem.watched
        })
      })

      const data = await response.json()

      if (data.success) {
        setWatchlist(prev => prev.map(item => 
          item.id === itemId ? { ...item, watched: !item.watched } : item
        ))
      } else {
        throw new Error(data.error || 'Failed to update watched status')
      }
    } catch (error) {
      console.error('Failed to update watched status:', error)
      alert('Failed to update watched status. Please try again.')
    }
  }

  const getImageUrl = (path: string, size = 'w500') => {
    return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
  }

  const getGenreNames = (genreIds: number[]) => {
    return genreIds.map(id => genres[id as keyof typeof genres]).filter(Boolean).join(', ')
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-600/20 text-red-300'
      case 'medium': return 'bg-yellow-600/20 text-yellow-300'
      case 'low': return 'bg-green-600/20 text-green-300'
      default: return 'bg-gray-600/20 text-gray-300'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-16 bg-white/10 rounded-lg mb-8"></div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-96 bg-white/10 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-black/20 border-b border-white/10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button 
              onClick={() => router.back()}
              variant="ghost" 
              size="sm"
              className="text-white hover:bg-white/10"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Film className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                FlickMate
              </span>
            </Link>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2 flex items-center">
              <Bookmark className="w-8 h-8 mr-3 text-purple-400" />
              My Watchlist
            </h1>
            <p className="text-gray-400">
              {filteredWatchlist.length} {filteredWatchlist.length === 1 ? 'item' : 'items'}
              {watchlist.length !== filteredWatchlist.length && ` of ${watchlist.length} total`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className={viewMode === 'grid' ? 'bg-purple-600 hover:bg-purple-700' : 'border-white/20 text-white hover:bg-white/10'}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
              className={viewMode === 'list' ? 'bg-purple-600 hover:bg-purple-700' : 'border-white/20 text-white hover:bg-white/10'}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Filters and Search */}
        <Card className="bg-black/30 border-white/20 backdrop-blur-md shadow-xl mb-8">
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search watchlist..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-black/20 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>
              </div>
              
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="bg-black/20 border-white/20 text-white">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="movie">Movies</SelectItem>
                  <SelectItem value="tv">TV Shows</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="bg-black/20 border-white/20 text-white">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterWatched} onValueChange={setFilterWatched}>
                <SelectTrigger className="bg-black/20 border-white/20 text-white">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="watched">Watched</SelectItem>
                  <SelectItem value="unwatched">Not Watched</SelectItem>
                </SelectContent>
              </Select>

              <Select value={`${sortBy}:${sortOrder}`} onValueChange={(value) => {
                const [field, order] = value.split(':')
                setSortBy(field)
                setSortOrder(order as 'asc' | 'desc')
              }}>
                <SelectTrigger className="bg-black/20 border-white/20 text-white">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="addedAt:desc">Recently Added</SelectItem>
                  <SelectItem value="addedAt:asc">Oldest Added</SelectItem>
                  <SelectItem value="title:asc">Title A-Z</SelectItem>
                  <SelectItem value="title:desc">Title Z-A</SelectItem>
                  <SelectItem value="rating:desc">Highest Rated</SelectItem>
                  <SelectItem value="rating:asc">Lowest Rated</SelectItem>
                  <SelectItem value="releaseDate:desc">Newest Release</SelectItem>
                  <SelectItem value="releaseDate:asc">Oldest Release</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Watchlist Grid/List */}
        {filteredWatchlist.length === 0 ? (
          <Card className="bg-black/30 border-white/20 backdrop-blur-md">
            <CardContent className="p-12 text-center">
              <Bookmark className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                {searchQuery || filterType !== 'all' || filterPriority !== 'all' || filterWatched !== 'all'
                  ? 'No matching items'
                  : 'Your watchlist is empty'
                }
              </h3>
              <p className="text-gray-400 mb-6">
                {searchQuery || filterType !== 'all' || filterPriority !== 'all' || filterWatched !== 'all'
                  ? 'Try adjusting your filters or search terms'
                  : 'Start adding movies and TV shows to keep track of what you want to watch'
                }
              </p>
              {!searchQuery && filterType === 'all' && filterPriority === 'all' && filterWatched === 'all' && (
                <Link href="/discover">
                  <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
                    Discover Content
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className={viewMode === 'grid' ? 'grid md:grid-cols-2 lg:grid-cols-4 gap-6' : 'space-y-4'}>
            {filteredWatchlist.map((item) => (
              <Card key={item.id} className={`bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group ${viewMode === 'list' ? 'p-0' : 'p-0'}`}>
                {viewMode === 'grid' ? (
                  <>
                    <div className="aspect-[2/3] relative overflow-hidden">
                      {item.poster_path ? (
                        <Image
                          src={getImageUrl(item.poster_path) || ''}
                          alt={item.title || item.name || 'Poster'}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                          {item.media_type === 'tv' ? <Tv className="w-16 h-16 text-white/50" /> : <Film className="w-16 h-16 text-white/50" />}
                        </div>
                      )}
                      
                      {/* Overlay with actions */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <div className="flex gap-2">
                          <Link href={item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`}>
                            <Button size="sm" className="bg-white/20 hover:bg-white/30 backdrop-blur-sm">
                              <Play className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleWatched(item.id)}
                            className="bg-white/20 hover:bg-white/30 backdrop-blur-sm border-white/20"
                          >
                            <Heart className={`w-4 h-4 ${item.watched ? 'fill-current text-red-400' : ''}`} />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeFromWatchlist(item)}
                            className="bg-white/20 hover:bg-white/30 backdrop-blur-sm border-white/20 hover:border-red-400 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Status badges */}
                      <div className="absolute top-2 left-2 flex flex-col gap-1">
                        <Badge className={getPriorityColor(item.priority)}>
                          {item.priority}
                        </Badge>
                        {item.watched && (
                          <Badge className="bg-green-600/20 text-green-300">
                            Watched
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-white mb-1 truncate">
                        {item.title || item.name}
                      </h3>
                      <p className="text-sm text-gray-400 mb-2">
                        {item.media_type === 'tv' ? 'TV Show' : 'Movie'} • {
                          item.release_date || item.first_air_date 
                            ? new Date(item.release_date || item.first_air_date || '').getFullYear()
                            : 'TBA'
                        }
                      </p>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center text-yellow-400">
                          <Star className="w-4 h-4 fill-current mr-1" />
                          <span className="text-sm">{(item.vote_average || 0).toFixed(1)}</span>
                        </div>
                        {item.userRating && (
                          <div className="flex items-center text-blue-400">
                            <Star className="w-4 h-4 fill-current mr-1" />
                            <span className="text-sm">My: {item.userRating}/10</span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 line-clamp-2">
                        {getGenreNames(item.genre_ids)}
                      </p>
                    </CardContent>
                  </>
                ) : (
                  <div className="flex gap-4 p-4">
                    <div className="w-20 h-28 flex-shrink-0 overflow-hidden rounded relative">
                      {item.poster_path ? (
                        <Image
                          src={getImageUrl(item.poster_path, 'w200') || ''}
                          alt={item.title || item.name || 'Poster'}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                          {item.media_type === 'tv' ? <Tv className="w-8 h-8 text-white/50" /> : <Film className="w-8 h-8 text-white/50" />}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-white">{item.title || item.name}</h3>
                          <p className="text-sm text-gray-400">
                            {item.media_type === 'tv' ? 'TV Show' : 'Movie'} • {
                              item.release_date || item.first_air_date 
                                ? new Date(item.release_date || item.first_air_date || '').getFullYear()
                                : 'TBA'
                            }
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getPriorityColor(item.priority)}>
                            {item.priority}
                          </Badge>
                          {item.watched && (
                            <Badge className="bg-green-600/20 text-green-300">
                              Watched
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-sm text-gray-300 mb-3 line-clamp-2">
                        {item.overview}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center text-yellow-400">
                            <Star className="w-4 h-4 fill-current mr-1" />
                            <span className="text-sm">{(item.vote_average || 0).toFixed(1)}</span>
                          </div>
                          {item.userRating && (
                            <div className="flex items-center text-blue-400">
                              <Star className="w-4 h-4 fill-current mr-1" />
                              <span className="text-sm">My: {item.userRating}/10</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex gap-2">
                          <Link href={item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`}>
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <Play className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleWatched(item.id)}
                            className="border-white/20 text-white hover:bg-white/10"
                          >
                            <Heart className={`w-4 h-4 ${item.watched ? 'fill-current text-red-400' : ''}`} />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeFromWatchlist(item)}
                            className="border-white/20 text-white hover:bg-white/10 hover:border-red-400 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}