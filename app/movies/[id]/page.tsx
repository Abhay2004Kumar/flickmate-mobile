'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

import { Dialog, DialogContent } from '@/components/ui/dialog'
import { 
  Star, 
  Calendar, 
  Clock, 
  Users, 
  Heart,
  Bookmark,
  Share2,
  Play,
  ArrowLeft,
  ExternalLink,
  Film,
  X,
  Globe
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useSession } from 'next-auth/react'

interface WatchlistItem {
  id: number
  title?: string
  name?: string
  media_type: 'movie' | 'tv'
}

interface MovieDetails {
  id: number
  title: string
  overview: string
  poster_path: string
  backdrop_path: string
  release_date: string
  runtime: number
  vote_average: number
  vote_count: number
  tagline?: string
  imdb_id?: string
  homepage?: string
  budget?: number
  revenue?: number
  genres: Array<{ id: number; name: string }>
  production_companies: Array<{ id: number; name: string; logo_path?: string }>
  videos?: {
    results: Array<{
      id: string
      key: string
      name: string
      type: string
      site: string
    }>
  }
  credits?: {
    cast: Array<{
      id: number
      name: string
      character: string
      profile_path?: string
    }>
    crew: Array<{
      id: number
      name: string
      job: string
      department: string
    }>
  }
}

export default function MovieDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  
  const [movie, setMovie] = useState<MovieDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [isInWatchlist, setIsInWatchlist] = useState(false)
  const [isFavorite, setIsFavorite] = useState(false)
  const [showTrailer, setShowTrailer] = useState(false)
  const [trailerKey, setTrailerKey] = useState<string | null>(null)
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null)

  useEffect(() => {
    if (id) {
      fetchMovieDetails(id as string)
    }
  }, [id])

  // Note: Watchlist and favorites status checking functions have been removed
  // The status will be checked when the respective buttons are clicked

  const fetchMovieDetails = async (movieId: string) => {
    try {
      const response = await fetch(`/api/movies/${movieId}`)
      const data = await response.json()
      
      if (data.success) {
        setMovie(data.data)
      } else {
        console.error('Failed to fetch movie details:', data.error)
      }
    } catch (error) {
      console.error('Failed to fetch movie details:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkWatchlistStatus = async () => {
    if (!movie || !session) return
    
    try {
      const response = await fetch('/api/watchlist')
      const data = await response.json()
      
      if (data.success) {
        console.log('=== WATCHLIST STATUS DEBUG ===')
        console.log('Movie object:', movie)
        console.log('Movie ID (raw):', movie.id, 'Type:', typeof movie.id)
        console.log('Watchlist data:', data.data)
        console.log('Watchlist items count:', data.data.length)
        
        data.data.forEach((item: WatchlistItem, index: number) => {
          console.log(`Item ${index}:`, {
            id: item.id,
            idType: typeof item.id,
            title: item.title,
            media_type: item.media_type,
            movieIdMatch: Number(item.id) === Number(movie.id),
            movieIdRawMatch: item.id === movie.id,
            mediaTypeMatch: item.media_type === 'movie'
          })
        })
        
        const isInList = data.data.some((item: WatchlistItem) => {
          const idMatch = Number(item.id) === Number(movie.id)
          const mediaTypeMatch = item.media_type === 'movie'
          console.log(`Checking item ${item.id}: idMatch=${idMatch}, mediaTypeMatch=${mediaTypeMatch}`)
          return idMatch && mediaTypeMatch
        })
        
        console.log('Final result - Movie ID:', movie.id, 'Found in watchlist:', isInList)
        console.log('=== END WATCHLIST DEBUG ===')
        setIsInWatchlist(isInList)
      }
    } catch (error) {
      console.error('Failed to check watchlist status:', error)
    }
  }

  const checkFavoritesStatus = async () => {
    if (!movie || !session) return
    
    try {
      const response = await fetch('/api/favorites')
      const data = await response.json()
      
      if (data.success) {
        console.log('=== FAVORITES STATUS DEBUG ===')
        console.log('Movie ID:', movie.id, 'Type:', typeof movie.id)
        console.log('Favorites data count:', data.data.length)
        
        const isInList = data.data.some((item: WatchlistItem) => {
          const idMatch = Number(item.id) === Number(movie.id)
          const mediaTypeMatch = item.media_type === 'movie'
          console.log(`Checking favorites item ${item.id}: idMatch=${idMatch}, mediaTypeMatch=${mediaTypeMatch}`)
          return idMatch && mediaTypeMatch
        })
        
        console.log('Favorites result - Found:', isInList)
        console.log('=== END FAVORITES DEBUG ===')
        setIsFavorite(isInList)
      }
    } catch (error) {
      console.error('Failed to check favorites status:', error)
    }
  }

  const getImageUrl = (path: string, size = 'w500') => {
    return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
  }

  const getPosterUrl = (path: string) => {
    return path ? `https://image.tmdb.org/t/p/w780${path}` : null
  }

  const getBackdropUrl = (path: string) => {
    return path ? `https://image.tmdb.org/t/p/original${path}` : null
  }

  const formatRuntime = (minutes: number) => {
    if (!minutes) return 'N/A'
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}h ${mins}m`
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const handleWatchlistToggle = async () => {
    if (!session) {
      router.push('/auth/signin')
      return
    }

    if (!movie) return

    try {
      if (isInWatchlist) {
        // Remove from watchlist
        const response = await fetch(`/api/watchlist?movieId=${movie.id}`, {
          method: 'DELETE',
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsInWatchlist(false)
          setNotification({message: 'Removed from watchlist', type: 'success'})
          // Refresh status to make sure it's in sync
          checkWatchlistStatus()
        } else {
          console.error('Failed to remove from watchlist:', data.error)
          setNotification({message: data.error || 'Failed to remove from watchlist', type: 'error'})
        }
      } else {
        // Add to watchlist
        const response = await fetch('/api/watchlist', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            movieId: movie.id,
            mediaType: 'movie'
          })
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsInWatchlist(true)
          setNotification({message: 'Added to watchlist', type: 'success'})
          // Refresh status to make sure it's in sync
          checkWatchlistStatus()
        } else if (response.status === 409 || data.alreadyExists) {
          // Handle "already in watchlist" case
          setIsInWatchlist(true)
          setNotification({message: 'Already in watchlist', type: 'success'})
          checkWatchlistStatus()
        } else {
          console.error('Failed to add to watchlist:', data.error)
          setNotification({message: data.error || 'Failed to add to watchlist', type: 'error'})
        }
      }
    } catch (error) {
      console.error('Watchlist toggle error:', error)
      setNotification({message: 'Network error. Please try again.', type: 'error'})
    }
  }

  const handleFavoriteToggle = async () => {
    if (!session) {
      router.push('/auth/signin')
      return
    }

    if (!movie) return

    try {
      if (isFavorite) {
        // Remove from favorites
        const response = await fetch(`/api/favorites?movieId=${movie.id}`, {
          method: 'DELETE',
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsFavorite(false)
          setNotification({message: 'Removed from favorites', type: 'success'})
          checkFavoritesStatus()
        } else {
          console.error('Failed to remove from favorites:', data.error)
          setNotification({message: data.error || 'Failed to remove from favorites', type: 'error'})
        }
      } else {
        // Add to favorites
        const response = await fetch('/api/favorites', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            movieId: movie.id,
            mediaType: 'movie'
          })
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsFavorite(true)
          setNotification({message: 'Added to favorites', type: 'success'})
          checkFavoritesStatus()
        } else if (response.status === 409 || data.alreadyExists) {
          // Handle "already in favorites" case
          setIsFavorite(true)
          setNotification({message: 'Already in favorites', type: 'success'})
          checkFavoritesStatus()
        } else {
          console.error('Failed to add to favorites:', data.error)
          setNotification({message: data.error || 'Failed to add to favorites', type: 'error'})
        }
      }
    } catch (error) {
      console.error('Favorites toggle error:', error)
      setNotification({message: 'Network error. Please try again.', type: 'error'})
    }
  }

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [notification])

  const handleShare = async () => {
    if (navigator.share && movie) {
      try {
        await navigator.share({
          title: movie.title,
          text: movie.overview,
          url: window.location.href,
        })
      } catch {
        navigator.clipboard.writeText(window.location.href)
      }
    } else {
      navigator.clipboard.writeText(window.location.href)
    }
  }

  const handleWatchTrailer = () => {
    if (movie?.videos?.results) {
      const trailer = movie.videos.results.find(
        video => (video.type === 'Trailer' || video.type === 'Teaser') && video.site === 'YouTube'
      )
      if (trailer) {
        setTrailerKey(trailer.key)
        setShowTrailer(true)
      } else {
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(movie.title + ' trailer')}`
        window.open(searchUrl, '_blank')
      }
    } else if (movie) {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(movie.title + ' trailer')}`
      window.open(searchUrl, '_blank')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-96 bg-white/10 rounded-lg mb-8"></div>
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1">
                <div className="aspect-[2/3] bg-white/10 rounded-lg"></div>
              </div>
              <div className="lg:col-span-2 space-y-4">
                <div className="h-12 bg-white/10 rounded"></div>
                <div className="h-4 bg-white/10 rounded w-2/3"></div>
                <div className="h-20 bg-white/10 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!movie) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Film className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-4">Movie not found</h1>
          <Button onClick={() => router.back()} variant="outline" className="border-white/20 text-white hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  const director = movie.credits?.crew.find(person => person.job === 'Director')
  const mainCast = movie.credits?.cast.slice(0, 8) || []

  return (
    <>
      {/* Notification Toast */}
      {notification && (
        <div className={`fixed top-24 right-4 z-50 px-4 py-3 rounded-lg shadow-lg transition-all duration-300 ${
          notification.type === 'success' 
            ? 'bg-green-600 text-white' 
            : 'bg-red-600 text-white'
        }`}>
          <div className="flex items-center space-x-2">
            <span>{notification.message}</span>
            <button 
              onClick={() => setNotification(null)}
              className="ml-2 hover:bg-white/20 rounded p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      
      {/* Navigation Header */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-black/20 border-b border-white/10">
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
          
          <div className="hidden md:flex items-center space-x-6">
            <Link href="/discover" className="text-gray-300 hover:text-white transition-colors text-sm">
              Discover
            </Link>
            <Link href="/search" className="text-gray-300 hover:text-white transition-colors text-sm">
              Search
            </Link>
          </div>
        </div>
      </nav>

      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-20">
        {/* Hero Section with Backdrop */}
        <div className="relative min-h-[90vh] overflow-hidden mt-0 pt-0" style={{ marginTop: 0, paddingTop: 0 }}>
          {movie.backdrop_path ? (
            <div className="absolute inset-0">
              <Image
                src={getBackdropUrl(movie.backdrop_path) || '/placeholder-backdrop.jpg'}
                alt={movie.title}
                className="w-full h-full object-cover object-center"
                fill
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/70 to-slate-900/30"></div>
              <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-slate-900/30"></div>
            </div>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-purple-900/70 to-slate-900"></div>
          )}

          {/* Main Content Overlay */}
          <div className="relative z-10 flex items-start justify-center min-h-[90vh] pt-0">
            <div className="container mx-auto px-4 pt-0">
              <div className="grid lg:grid-cols-5 gap-8 items-start max-w-7xl mx-auto pt-0">
                {/* Poster */}
                <div className="lg:col-span-2 flex justify-center lg:justify-end items-start mt-0 pt-0">
                  <div className="relative group mt-0 pt-0" style={{ marginTop: 0, paddingTop: 0 }}>
                    <div className="overflow-hidden bg-black/20 border border-white/20 backdrop-blur-sm shadow-2xl transform transition-transform duration-300 hover:scale-105 w-80 lg:w-96 rounded-lg p-0 m-0 mt-0" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                      {movie.poster_path ? (
                        <Image
                          src={getPosterUrl(movie.poster_path) || '/placeholder-poster.jpg'}
                          alt={movie.title}
                          className="w-full aspect-[2/3] object-cover block m-0 p-0 border-none outline-none"
                          style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}
                          width={400}
                          height={600}
                        />
                      ) : (
                        <div className="w-full aspect-[2/3] bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center m-0 p-0" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                          <Film className="w-20 h-20 text-gray-400" />
                        </div>
                      )}
                    </div>
                    {/* Glow effect behind poster */}
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/30 to-pink-500/30 blur-2xl scale-110 -z-10 opacity-60"></div>
                  </div>
                </div>

                {/* Movie Info */}
                <div className="lg:col-span-3 flex items-start lg:items-center pt-0 mt-0">
                  <div className="w-full space-y-6 text-center lg:text-left mt-0 pt-0">
                    <div className="space-y-4">
                      <h1 className="text-4xl md:text-5xl lg:text-7xl font-bold text-white leading-tight tracking-tight">
                        {movie.title}
                      </h1>

                      {movie.tagline && (
                        <p className="text-xl md:text-2xl text-gray-300 italic font-light max-w-3xl mx-auto lg:mx-0">
                          &ldquo;{movie.tagline}&rdquo;
                        </p>
                      )}
                    </div>

                    {/* Meta Info */}
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-8 text-gray-200">
                      {movie.release_date && (
                        <div className="flex items-center bg-black/30 backdrop-blur-sm rounded-full px-4 py-2">
                          <Calendar className="w-5 h-5 mr-3 text-purple-400" />
                          <span className="text-lg font-medium">{new Date(movie.release_date).getFullYear()}</span>
                        </div>
                      )}
                      <div className="flex items-center bg-black/30 backdrop-blur-sm rounded-full px-4 py-2">
                        <Clock className="w-5 h-5 mr-3 text-purple-400" />
                        <span className="text-lg font-medium">{formatRuntime(movie.runtime)}</span>
                      </div>
                      {movie.vote_average && (
                        <div className="flex items-center bg-black/30 backdrop-blur-sm rounded-full px-4 py-2">
                          <Star className="w-5 h-5 mr-3 text-yellow-400 fill-current" />
                          <span className="text-lg font-semibold">{movie.vote_average.toFixed(1)}</span>
                          <span className="text-sm ml-2 text-gray-400 hidden sm:inline">({movie.vote_count?.toLocaleString() || 0})</span>
                        </div>
                      )}
                    </div>

                    {/* Genres */}
                    {movie.genres && movie.genres.length > 0 && (
                      <div className="flex flex-wrap justify-center lg:justify-start gap-3">
                        {movie.genres.map((genre) => (
                          <Badge key={genre.id} className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-5 py-2 text-sm font-medium rounded-full shadow-lg">
                            {genre.name}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap justify-center lg:justify-start gap-4">
                      <Button 
                        onClick={handleWatchTrailer}
                        className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-8 py-4 text-lg font-semibold shadow-xl transform transition-all duration-200 hover:scale-105"
                        size="lg"
                      >
                        <Play className="w-6 h-6 mr-3 fill-current" />
                        Watch Trailer
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleWatchlistToggle}
                        className={`border-2 border-white/40 text-white hover:bg-white/20 backdrop-blur-sm px-6 py-4 text-base font-medium shadow-lg transition-all duration-200 hover:scale-105 ${
                          isInWatchlist ? 'bg-white/20 border-white/60' : ''
                        }`}
                        size="lg"
                      >
                        <Bookmark className={`w-5 h-5 mr-3 ${isInWatchlist ? 'fill-current text-purple-400' : ''}`} />
                        {isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleFavoriteToggle}
                        className={`border-2 border-white/40 text-white hover:bg-white/20 backdrop-blur-sm px-6 py-4 text-base font-medium shadow-lg transition-all duration-200 hover:scale-105 ${
                          isFavorite ? 'bg-white/20 border-white/60' : ''
                        }`}
                        size="lg"
                      >
                        <Heart className={`w-5 h-5 mr-3 ${isFavorite ? 'fill-current text-red-400' : ''}`} />
                        {isFavorite ? 'Favorited' : 'Add to Favorites'}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={handleShare} 
                        className="border-2 border-white/40 text-white hover:bg-white/20 backdrop-blur-sm px-6 py-4 text-base font-medium shadow-lg transition-all duration-200 hover:scale-105"
                        size="lg"
                      >
                        <Share2 className="w-5 h-5 mr-3" />
                        Share
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="bg-gradient-to-b from-slate-900/50 to-slate-900 py-16">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-3 gap-12 max-w-7xl mx-auto">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-8">
                {/* Overview */}
                <Card className="bg-black/30 border-white/20 backdrop-blur-md shadow-xl">
                  <CardContent className="p-8">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center">
                      <span className="w-1 h-8 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-4"></span>
                      Overview
                    </h2>
                    <p className="text-gray-200 text-lg leading-relaxed">
                      {movie.overview}
                    </p>
                  </CardContent>
                </Card>

                {/* Cast & Crew */}
                <Card className="bg-black/30 border-white/20 backdrop-blur-md shadow-xl">
                <CardContent className="p-8">
                  <h2 className="text-3xl font-bold text-white mb-6 flex items-center">
                    <span className="w-1 h-8 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-4"></span>
                    Cast & Crew
                  </h2>
                  
                  {director && (
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-white mb-2">Director</h3>
                      <p className="text-gray-300">{director.name}</p>
                    </div>
                  )}

                  {mainCast.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-4">Main Cast</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {mainCast.map((actor) => (
                          <div key={actor.id} className="text-center">
                            <div className="w-20 h-20 mx-auto mb-2 rounded-full overflow-hidden bg-gray-700">
                              {actor.profile_path ? (
                                <Image
                                  src={getImageUrl(actor.profile_path, 'w185') || '/placeholder-avatar.jpg'}
                                  alt={actor.name}
                                  className="w-full h-full object-cover"
                                  width={80}
                                  height={80}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Users className="w-8 h-8 text-gray-400" />
                                </div>
                              )}
                            </div>
                            <p className="text-white text-sm font-medium">{actor.name}</p>
                            <p className="text-gray-400 text-xs">{actor.character}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Movie Details */}
              <Card className="bg-black/30 border-white/20 backdrop-blur-md shadow-xl">
                <CardContent className="p-6">
                  <h3 className="text-2xl font-semibold text-white mb-4 flex items-center">
                    <span className="w-1 h-6 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-3"></span>
                    Details
                  </h3>
                  <div className="space-y-4">
                    {movie.release_date && (
                      <div>
                        <span className="text-gray-400 block text-sm">Release Date</span>
                        <span className="text-white">{new Date(movie.release_date).toLocaleDateString()}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-400 block text-sm">Runtime</span>
                      <span className="text-white">{formatRuntime(movie.runtime)}</span>
                    </div>
                    {movie.vote_average && (
                      <div>
                        <span className="text-gray-400 block text-sm">Rating</span>
                        <span className="text-white">{movie.vote_average.toFixed(1)}/10</span>
                      </div>
                    )}
                    {movie.budget && movie.budget > 0 && (
                      <div>
                        <span className="text-gray-400 block text-sm">Budget</span>
                        <span className="text-white">{formatCurrency(movie.budget)}</span>
                      </div>
                    )}
                    {movie.revenue && movie.revenue > 0 && (
                      <div>
                        <span className="text-gray-400 block text-sm">Revenue</span>
                        <span className="text-white">{formatCurrency(movie.revenue)}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2 mt-6">
                    {movie.imdb_id && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-white/20 text-white hover:bg-white/10"
                        onClick={() => window.open(`https://www.imdb.com/title/${movie.imdb_id}`, '_blank')}
                      >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        IMDb
                      </Button>
                    )}
                    {movie.homepage && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-white/20 text-white hover:bg-white/10"
                        onClick={() => window.open(movie.homepage, '_blank')}
                      >
                        <Globe className="w-4 h-4 mr-1" />
                        Website
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Production Companies */}
              {movie.production_companies && movie.production_companies.length > 0 && (
                <Card className="bg-black/30 border-white/20 backdrop-blur-md shadow-xl">
                  <CardContent className="p-6">
                    <h3 className="text-2xl font-semibold text-white mb-4 flex items-center">
                      <span className="w-1 h-6 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-3"></span>
                      Production
                    </h3>
                    <div className="space-y-3">
                      {movie.production_companies.slice(0, 5).map((company) => (
                        <div key={company.id} className="flex items-center gap-3">
                          {company.logo_path && (
                            <Image
                              src={getImageUrl(company.logo_path, 'w92') || '/placeholder-logo.jpg'}
                              alt={company.name}
                              className="w-8 h-8 object-contain"
                              width={32}
                              height={32}
                            />
                          )}
                          <span className="text-gray-300 text-sm">{company.name}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trailer Modal */}
      <Dialog open={showTrailer} onOpenChange={setShowTrailer}>
        <DialogContent className="max-w-4xl w-full p-0 bg-black border-gray-800">
          <div className="relative aspect-video">
            <Button
              onClick={() => setShowTrailer(false)}
              className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white p-2 h-auto"
            >
              <X className="w-4 h-4" />
            </Button>
            {trailerKey && (
              <iframe
                src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1`}
                title="Movie Trailer"
                className="w-full h-full"
                allowFullScreen
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
