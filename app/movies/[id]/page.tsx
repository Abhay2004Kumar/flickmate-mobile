'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Reviews } from '@/components/reviews'

import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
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
  const [sharePopoverOpen, setSharePopoverOpen] = useState(false)

  useEffect(() => {
    if (id) {
      fetchMovieDetails(id as string)
    }
  }, [id])

  // Keyboard shortcut for sharing (Ctrl/Cmd + Shift + S)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'S') {
        event.preventDefault()
        handleCopyLink()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const fetchMovieDetails = async (movieId: string) => {
    try {
      // Set loading to true and show a message about saving to database
      setLoading(true)
      
      // First, ensure movie is saved to database (the API now auto-saves)
      const response = await fetch(`/api/movies/${movieId}`)
      const data = await response.json()
      
      if (data.success) {
        // Add a small delay to ensure database operations complete
        // and to show user that the movie is being processed
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setMovie(data.data)
        console.log('Movie loaded and saved to database:', data.data.title)
      } else {
        console.error('Failed to fetch movie details:', data.error)
      }
    } catch (error) {
      console.error('Failed to fetch movie details:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkWatchlistStatus = useCallback(async () => {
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
  }, [movie, session])

  const checkFavoritesStatus = useCallback(async () => {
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
  }, [movie, session])

  // Check watchlist and favorites status when movie and session are available
  useEffect(() => {
    if (movie && session) {
      checkWatchlistStatus()
      checkFavoritesStatus()
    }
  }, [movie, session, checkWatchlistStatus, checkFavoritesStatus])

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

  const handleNativeShare = async () => {
    if (!movie) return

    const shareData = {
      title: `${movie.title} - FlickMate`,
      text: `Check out "${movie.title}" on FlickMate! ${movie.overview?.substring(0, 100)}${movie.overview && movie.overview.length > 100 ? '...' : ''}`,
      url: window.location.href,
    }

    // Try native share API first (mobile devices)
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share(shareData)
        setNotification({message: 'Shared successfully!', type: 'success'})
        setSharePopoverOpen(false)
        return
      } catch (error: unknown) {
        // User cancelled or error occurred
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('Share failed:', error)
        }
      }
    }

    // Fallback: Copy to clipboard
    handleCopyLink()
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setNotification({message: 'Movie link copied to clipboard!', type: 'success'})
      setSharePopoverOpen(false)
    } catch (error) {
      console.error('Copy to clipboard failed:', error)
      setNotification({message: 'Failed to copy link. Please copy the URL manually.', type: 'error'})
    }
  }

  const handleSocialShare = (platform: string) => {
    if (!movie) return

    const url = encodeURIComponent(window.location.href)
    const title = encodeURIComponent(`Check out "${movie.title}" on FlickMate!`)

    let shareUrl = ''

    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${title}`
        break
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`
        break
      case 'reddit':
        shareUrl = `https://reddit.com/submit?url=${url}&title=${title}`
        break
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
        break
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${title}%20${url}`
        break
      default:
        return
    }

    window.open(shareUrl, '_blank', 'width=600,height=400')
    setNotification({message: `Sharing on ${platform}...`, type: 'success'})
    setSharePopoverOpen(false)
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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            {/* Loading spinner */}
            <div className="w-16 h-16 mx-auto mb-6 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
            
            {/* Loading message */}
            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-white">
                Preparing Movie Details
              </h2>
              <p className="text-gray-300 max-w-md mx-auto">
                We&apos;re saving this movie to our database to ensure you get the best experience with reviews, ratings, and personalized features.
              </p>
              
              {/* Progress dots */}
              <div className="flex justify-center space-x-2 mt-6">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" style={{ animationDelay: '200ms' }}></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" style={{ animationDelay: '400ms' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!movie) {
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
        <div className={`fixed top-20 md:top-24 left-4 right-4 md:left-auto md:right-4 md:w-auto max-w-sm md:max-w-md z-50 px-4 py-3 rounded-lg shadow-lg transition-all duration-300 ${
          notification.type === 'success' 
            ? 'bg-green-600 text-white' 
            : 'bg-red-600 text-white'
        }`}>
          <div className="flex items-center justify-between space-x-2">
            <span className="text-sm md:text-base flex-1">{notification.message}</span>
            <button 
              onClick={() => setNotification(null)}
              className="ml-2 hover:bg-white/20 rounded p-1 flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      
      {/* Navigation Header */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-black/30 border-b border-white/10">
        <div className="container mx-auto px-4 py-3 md:py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2 md:space-x-4">
            <Button 
              onClick={() => router.back()}
              variant="ghost" 
              size="sm"
              className="text-white hover:bg-white/10 px-2 md:px-4"
            >
              <ArrowLeft className="w-4 h-4 mr-1 md:mr-2" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-6 h-6 md:w-8 md:h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Film className="w-3 h-3 md:w-5 md:h-5 text-white" />
              </div>
              <span className="text-lg md:text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent hidden sm:block">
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

      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-16 md:pt-20">
        {/* Hero Section with Backdrop */}
        <div className="relative min-h-screen md:min-h-[90vh] overflow-hidden">
          {movie.backdrop_path ? (
            <div className="absolute inset-0">
              <Image
                src={getBackdropUrl(movie.backdrop_path) || '/placeholder-backdrop.jpg'}
                alt={movie.title}
                className="w-full h-full object-cover object-center"
                fill
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-slate-900/40"></div>
              <div className="absolute inset-0 bg-gradient-to-r from-slate-900/95 via-slate-900/70 to-slate-900/50"></div>
            </div>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-purple-900/70 to-slate-900"></div>
          )}

          {/* Main Content Overlay */}
          <div className="relative z-10 flex items-center justify-center min-h-screen py-6 sm:py-8 md:py-16">
            <div className="container-mobile mx-auto">
              <div className="flex flex-col lg:grid lg:grid-cols-5 gap-6 sm:gap-8 lg:gap-12 items-center lg:items-start max-w-7xl mx-auto">
                {/* Poster */}
                <div className="lg:col-span-2 flex justify-center lg:justify-end items-start order-1 lg:order-1">
                  <div className="relative group">
                    <div className="overflow-hidden bg-black/20 border border-white/20 backdrop-blur-sm shadow-2xl transform transition-transform duration-300 hover:scale-105 w-40 sm:w-48 md:w-56 lg:w-80 xl:w-96 rounded-lg">
                      {movie.poster_path ? (
                        <Image
                          src={getPosterUrl(movie.poster_path) || '/placeholder-poster.jpg'}
                          alt={movie.title}
                          className="w-full aspect-[2/3] object-cover"
                          width={400}
                          height={600}
                        />
                      ) : (
                        <div className="w-full aspect-[2/3] bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center">
                          <Film className="w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 text-gray-400" />
                        </div>
                      )}
                    </div>
                    {/* Glow effect behind poster */}
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/30 to-pink-500/30 blur-2xl scale-110 -z-10 opacity-60"></div>
                  </div>
                </div>

                {/* Movie Info */}
                <div className="lg:col-span-3 flex items-center justify-center lg:items-start order-2 lg:order-2 w-full">
                  <div className="w-full space-y-3 sm:space-y-4 md:space-y-6 text-center lg:text-left">
                    <div className="space-y-2 sm:space-y-3 md:space-y-4">
                      <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-5xl xl:text-6xl font-bold text-white leading-tight tracking-tight px-2 sm:px-0">
                        {movie.title}
                      </h1>

                      {movie.tagline && (
                        <p className="text-sm sm:text-base md:text-lg lg:text-xl text-gray-300 italic font-light max-w-xl sm:max-w-2xl lg:max-w-3xl mx-auto lg:mx-0 px-2 sm:px-0">
                          &ldquo;{movie.tagline}&rdquo;
                        </p>
                      )}
                    </div>

                    {/* Meta Info */}
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3 md:gap-4 lg:gap-6 text-gray-200 px-2 sm:px-0">
                      {movie.release_date && (
                        <div className="group flex items-center bg-slate-800/60 hover:bg-slate-700/80 border border-slate-600/40 hover:border-purple-400/40 backdrop-blur-sm rounded-2xl px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 md:py-3 transition-all duration-300 shadow-lg hover:shadow-purple-500/10">
                          <Calendar className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-2 text-purple-400 group-hover:text-purple-300 transition-colors duration-300" />
                          <span className="text-xs sm:text-sm md:text-base font-medium group-hover:text-white transition-colors duration-300">{new Date(movie.release_date).getFullYear()}</span>
                        </div>
                      )}
                      <div className="group flex items-center bg-slate-800/60 hover:bg-slate-700/80 border border-slate-600/40 hover:border-purple-400/40 backdrop-blur-sm rounded-2xl px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 md:py-3 transition-all duration-300 shadow-lg hover:shadow-purple-500/10">
                        <Clock className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-2 text-purple-400 group-hover:text-purple-300 transition-colors duration-300" />
                        <span className="text-xs sm:text-sm md:text-base font-medium group-hover:text-white transition-colors duration-300">{formatRuntime(movie.runtime)}</span>
                      </div>
                      {movie.vote_average && (
                        <div className="group flex items-center bg-slate-800/60 hover:bg-slate-700/80 border border-slate-600/40 hover:border-yellow-400/40 backdrop-blur-sm rounded-2xl px-3 sm:px-4 md:px-5 py-2 sm:py-2.5 md:py-3 transition-all duration-300 shadow-lg hover:shadow-yellow-500/10">
                          <Star className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-2 text-yellow-400 fill-current group-hover:text-yellow-300 transition-colors duration-300" />
                          <span className="text-xs sm:text-sm md:text-base font-semibold group-hover:text-white transition-colors duration-300">{movie.vote_average.toFixed(1)}</span>
                          <span className="text-xs ml-1 text-gray-400 hidden sm:inline group-hover:text-gray-300 transition-colors duration-300">TMDb</span>
                        </div>
                      )}
                    </div>

                    {/* Genres */}
                    {movie.genres && movie.genres.length > 0 && (
                      <div className="flex flex-wrap justify-center lg:justify-start gap-2 md:gap-3 max-w-full">
                        {movie.genres.slice(0, 6).map((genre, index) => (
                          <div 
                            key={genre.id} 
                            className="relative group"
                            style={{ animationDelay: `${index * 100}ms` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-full blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            <Badge className="relative bg-slate-800/80 hover:bg-slate-700/90 border border-slate-600/50 hover:border-purple-400/50 text-gray-200 hover:text-white px-4 md:px-5 lg:px-6 py-2 md:py-2.5 text-xs md:text-sm font-medium rounded-full shadow-lg backdrop-blur-sm transition-all duration-300 whitespace-nowrap transform hover:scale-105 hover:shadow-purple-500/25 animate-fade-in">
                              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                              <span className="relative z-10">{genre.name}</span>
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row flex-wrap justify-center lg:justify-start gap-2 sm:gap-3 md:gap-4 w-full max-w-2xl mx-auto lg:mx-0 px-2 sm:px-0">
                      <Button 
                        onClick={handleWatchTrailer}
                        className="group relative overflow-hidden bg-gradient-to-r from-red-600 via-red-700 to-red-800 hover:from-red-700 hover:via-red-800 hover:to-red-900 text-white px-6 md:px-8 py-3 md:py-4 text-base md:text-lg font-semibold shadow-xl hover:shadow-red-500/25 transform transition-all duration-300 hover:scale-105 flex-1 sm:flex-none border border-red-500/20 hover:border-red-400/40"
                        size="lg"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                        <Play className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3 fill-current relative z-10" />
                        <span className="hidden sm:inline relative z-10">Watch Trailer</span>
                        <span className="sm:hidden relative z-10">Trailer</span>
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleWatchlistToggle}
                        className={`group relative overflow-hidden border-2 backdrop-blur-sm px-4 md:px-6 py-3 md:py-4 text-sm md:text-base font-medium shadow-lg transition-all duration-300 hover:scale-105 flex-1 sm:flex-none ${
                          isInWatchlist 
                            ? 'bg-purple-600/20 border-purple-400/60 text-purple-200 hover:bg-purple-500/30 hover:border-purple-300/70 shadow-purple-500/20' 
                            : 'bg-slate-800/60 border-slate-600/60 text-gray-200 hover:bg-slate-700/80 hover:border-purple-400/60 hover:text-white hover:shadow-purple-500/20'
                        }`}
                        size="lg"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/10 to-purple-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                        <Bookmark className={`w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3 relative z-10 transition-colors duration-300 ${isInWatchlist ? 'fill-current text-purple-400' : 'group-hover:text-purple-400'}`} />
                        <span className="hidden md:inline relative z-10">{isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}</span>
                        <span className="md:hidden relative z-10">{isInWatchlist ? 'Added' : 'Watchlist'}</span>
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleFavoriteToggle}
                        className={`group relative overflow-hidden border-2 backdrop-blur-sm px-4 md:px-6 py-3 md:py-4 text-sm md:text-base font-medium shadow-lg transition-all duration-300 hover:scale-105 flex-1 sm:flex-none ${
                          isFavorite 
                            ? 'bg-red-600/20 border-red-400/60 text-red-200 hover:bg-red-500/30 hover:border-red-300/70 shadow-red-500/20' 
                            : 'bg-slate-800/60 border-slate-600/60 text-gray-200 hover:bg-slate-700/80 hover:border-red-400/60 hover:text-white hover:shadow-red-500/20'
                        }`}
                        size="lg"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-red-500/0 via-red-500/10 to-red-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                        <Heart className={`w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3 relative z-10 transition-colors duration-300 ${isFavorite ? 'fill-current text-red-400' : 'group-hover:text-red-400'}`} />
                        <span className="hidden md:inline relative z-10">{isFavorite ? 'Favorited' : 'Add to Favorites'}</span>
                        <span className="md:hidden relative z-10">{isFavorite ? 'Liked' : 'Favorite'}</span>
                      </Button>
                      <Popover open={sharePopoverOpen} onOpenChange={setSharePopoverOpen}>
                        <PopoverTrigger asChild>
                          <Button 
                            variant="outline" 
                            className="group relative overflow-hidden bg-slate-800/60 border-2 border-slate-600/60 text-gray-200 hover:bg-slate-700/80 hover:border-blue-400/60 hover:text-white backdrop-blur-sm px-4 md:px-6 py-3 md:py-4 text-sm md:text-base font-medium shadow-lg hover:shadow-blue-500/20 transition-all duration-300 hover:scale-105 flex-1 sm:flex-none"
                            size="lg"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-blue-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                            <Share2 className="w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3 relative z-10 group-hover:text-blue-400 transition-colors duration-300" />
                            <span className="relative z-10">Share</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent 
                          className="w-72 sm:w-80 bg-black/95 backdrop-blur-md border-white/20 text-white shadow-2xl mx-4"
                          side="bottom"
                          align="center"
                          sideOffset={8}
                        >
                          <div className="space-y-4">
                            <h4 className="font-semibold text-lg text-center border-b border-white/20 pb-3">Share &ldquo;{movie?.title}&rdquo;</h4>
                            
                            <div className="space-y-2">
                              {/* Native Share (Mobile) */}
                              {typeof navigator !== 'undefined' && 'share' in navigator && (
                                <>
                                  <Button
                                    variant="ghost"
                                    className="w-full justify-start hover:bg-white/10 text-white"
                                    onClick={handleNativeShare}
                                  >
                                    <Share2 className="w-4 h-4 mr-3" />
                                    Share via device...
                                  </Button>
                                  <div className="border-t border-white/10 my-2"></div>
                                </>
                              )}
                              
                              {/* Copy Link */}
                              <Button
                                variant="ghost"
                                className="w-full justify-start hover:bg-white/10 text-white"
                                onClick={handleCopyLink}
                              >
                                <ExternalLink className="w-4 h-4 mr-3" />
                                Copy Link
                              </Button>
                            </div>
                            
                            <div className="border-t border-white/10 pt-2">
                              <p className="text-xs text-gray-400 mb-3 text-center">Share on social media</p>
                            
                            {/* Social Media Options */}
                            <div className="space-y-2">
                              <Button
                                variant="ghost"
                                className="w-full justify-start hover:bg-blue-500/20 text-blue-400 hover:text-blue-300"
                                onClick={() => handleSocialShare('twitter')}
                              >
                                <div className="w-5 h-5 mr-3 flex items-center justify-center bg-blue-500 rounded text-white font-bold text-xs">
                                  X
                                </div>
                                Share on X (Twitter)
                              </Button>
                              
                              <Button
                                variant="ghost"
                                className="w-full justify-start hover:bg-blue-600/20 text-blue-500 hover:text-blue-400"
                                onClick={() => handleSocialShare('facebook')}
                              >
                                <div className="w-5 h-5 mr-3 flex items-center justify-center bg-blue-600 rounded text-white font-bold text-xs">
                                  f
                                </div>
                                Share on Facebook
                              </Button>
                              
                              <Button
                                variant="ghost"
                                className="w-full justify-start hover:bg-orange-500/20 text-orange-400 hover:text-orange-300"
                                onClick={() => handleSocialShare('reddit')}
                              >
                                <div className="w-5 h-5 mr-3 flex items-center justify-center bg-orange-500 rounded-full text-white font-bold text-xs">
                                  r
                                </div>
                                Share on Reddit
                              </Button>
                              
                              <Button
                                variant="ghost"
                                className="w-full justify-start hover:bg-green-500/20 text-green-400 hover:text-green-300"
                                onClick={() => handleSocialShare('whatsapp')}
                              >
                                <div className="w-5 h-5 mr-3 flex items-center justify-center bg-green-500 rounded-full text-white font-bold text-xs">
                                  &#8243;
                                </div>
                                Share on WhatsApp
                              </Button>
                              
                              <Button
                                variant="ghost"
                                className="w-full justify-start hover:bg-blue-700/20 text-blue-400 hover:text-blue-300"
                                onClick={() => handleSocialShare('linkedin')}
                              >
                                <div className="w-5 h-5 mr-3 flex items-center justify-center bg-blue-700 rounded text-white font-bold text-xs">
                                  in
                                </div>
                                Share on LinkedIn
                              </Button>
                            </div>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="bg-gradient-to-b from-slate-900/50 to-slate-900 py-8 md:py-16">
          <div className="container mx-auto px-4">
            <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 md:gap-8 lg:gap-12 max-w-7xl mx-auto">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6 md:space-y-8">
                {/* Overview */}
                <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50 backdrop-blur-xl shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 group animate-fade-in">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  <CardContent className="relative p-4 md:p-6 lg:p-8">
                    <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-4 md:mb-6 flex items-center group">
                      <span className="w-1 h-6 md:h-8 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-3 md:mr-4 group-hover:w-2 transition-all duration-300"></span>
                      <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">Overview</span>
                    </h2>
                    <p className="text-gray-200 text-base md:text-lg leading-relaxed">
                      {movie.overview}
                    </p>
                  </CardContent>
                </Card>

                {/* Cast & Crew */}
                <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50 backdrop-blur-xl shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 group animate-fade-in">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <CardContent className="relative p-4 md:p-6 lg:p-8">
                  <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-4 md:mb-6 flex items-center group">
                    <span className="w-1 h-6 md:h-8 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-3 md:mr-4 group-hover:w-2 transition-all duration-300"></span>
                    <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">Cast & Crew</span>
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
                        {mainCast.map((actor, index) => (
                          <div key={actor.id} className={`text-center group hover:transform hover:scale-105 transition-all duration-300 animate-fade-in`} style={{animationDelay: `${index * 100}ms`}}>
                            <div className="relative w-20 h-20 md:w-24 md:h-24 mx-auto mb-3 rounded-full overflow-hidden bg-gradient-to-br from-slate-700 to-slate-800 ring-2 ring-slate-600/50 group-hover:ring-purple-500/50 transition-all duration-300">
                              {actor.profile_path ? (
                                <Image
                                  src={getImageUrl(actor.profile_path, 'w185') || '/placeholder-avatar.jpg'}
                                  alt={actor.name}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                  width={96}
                                  height={96}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-600 to-slate-700">
                                  <Users className="w-8 h-8 md:w-10 md:h-10 text-slate-400 group-hover:text-purple-400 transition-colors duration-300" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            </div>
                            <p className="text-white text-sm md:text-base font-semibold mb-1 group-hover:text-purple-300 transition-colors duration-300">{actor.name}</p>
                            <p className="text-slate-400 text-xs md:text-sm group-hover:text-slate-300 transition-colors duration-300">{actor.character}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Reviews Section */}
              <Reviews 
                movieId={id as string} 
                contentType="movie" 
                contentTitle={movie.title}
              />
              </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Movie Details */}
              <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50 backdrop-blur-xl shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 group animate-fade-in">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <CardContent className="relative p-4 md:p-6">
                  <h3 className="text-lg md:text-xl lg:text-2xl font-semibold text-white mb-4 flex items-center group">
                    <span className="w-1 h-5 md:h-6 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-2 md:mr-3 group-hover:w-2 transition-all duration-300"></span>
                    <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">Details</span>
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
                <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50 backdrop-blur-xl shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 group animate-fade-in">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  <CardContent className="relative p-4 md:p-6">
                    <h3 className="text-lg md:text-xl lg:text-2xl font-semibold text-white mb-4 flex items-center group">
                      <span className="w-1 h-5 md:h-6 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-2 md:mr-3 group-hover:w-2 transition-all duration-300"></span>
                      <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">Production</span>
                    </h3>
                    <div className="space-y-3 md:space-y-4">
                      {movie.production_companies.slice(0, 5).map((company, index) => (
                        <div key={company.id} className={`flex items-center gap-3 md:gap-4 p-2 md:p-3 rounded-lg bg-slate-800/30 hover:bg-slate-700/50 transition-all duration-300 group animate-fade-in`} style={{animationDelay: `${index * 100}ms`}}>
                          {company.logo_path && (
                            <div className="flex-shrink-0 w-10 h-10 md:w-12 md:h-12 bg-white/10 rounded-lg flex items-center justify-center group-hover:bg-white/20 transition-colors duration-300">
                              <Image
                                src={getImageUrl(company.logo_path, 'w92') || '/placeholder-logo.jpg'}
                                alt={company.name}
                                className="w-6 h-6 md:w-8 md:h-8 object-contain filter brightness-90 group-hover:brightness-110 transition-all duration-300"
                                width={32}
                                height={32}
                              />
                            </div>
                          )}
                          <span className="text-slate-300 text-sm md:text-base font-medium group-hover:text-white transition-colors duration-300">{company.name}</span>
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
