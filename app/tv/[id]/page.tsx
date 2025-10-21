'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Reviews } from '@/components/reviews'
import { 
  Star, 
  Calendar, 
  Tv, 
  Users, 
  Eye,
  Bookmark,
  Share2,
  Play,
  ArrowLeft,
  ExternalLink
} from 'lucide-react'
import { useSession, signIn } from 'next-auth/react'

interface TVShowDetails {
  id: number
  name: string
  original_name: string
  overview: string
  poster_path: string
  backdrop_path: string
  posterUrl: string
  backdropUrl: string
  logoUrl?: string
  first_air_date: string
  last_air_date: string
  number_of_seasons: number
  number_of_episodes: number
  episode_run_time: number[]
  vote_average: number
  vote_count: number
  popularity: number
  genres: Array<{ id: number; name: string }>
  networks: Array<{ id: number; name: string; logo_path?: string }>
  production_companies: Array<{ id: number; name: string; logo_path?: string }>
  created_by: Array<{ id: number; name: string; profile_path?: string }>
  seasons: Array<{
    id: number
    name: string
    season_number: number
    episode_count: number
    air_date: string
    poster_path?: string
    overview?: string
  }>
  seasonsDetails?: Array<{
    id: number
    name: string
    season_number: number
    episodes: Array<{
      id: number
      name: string
      episode_number: number
      air_date: string
      overview: string
      still_path?: string
      vote_average: number
      runtime?: number
    }>
  }>
  credits?: {
    cast: Array<{
      id: number
      name: string
      character: string
      profile_path?: string
      order: number
    }>
    crew: Array<{
      id: number
      name: string
      job: string
      department: string
      profile_path?: string
    }>
  }
  videos?: {
    results: Array<{
      id: string
      key: string
      name: string
      type: string
      site: string
    }>
  }
  status: string
  type: string
  tagline?: string
  origin_country: string[]
  original_language: string
  spoken_languages: Array<{ iso_639_1: string; name: string }>
}

// interface Season {
//   id: number
//   name: string
//   season_number: number
//   episode_count: number
//   air_date: string
//   poster_path?: string
//   overview?: string
// }

interface WatchlistItem {
  id: string
  media_type: 'movie' | 'tv'
}

interface WatchedItem {
  id: string
  media_type: 'movie' | 'tv'
}

export default function TVShowDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const [tvShow, setTVShow] = useState<TVShowDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isInWatchlist, setIsInWatchlist] = useState(false)
  const [isWatched, setIsWatched] = useState(false)

  const [showTrailerModal, setShowTrailerModal] = useState(false)
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null)
  const [sharePopoverOpen, setSharePopoverOpen] = useState(false)

  // Auto-dismiss notification after 3 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null)
      }, 3000)
      
      return () => clearTimeout(timer)
    }
  }, [notification])

  const fetchTVShowDetails = useCallback(async (tvId: string) => {
    setLoading(true)
    setError(null)
    try {
      // First, ensure TV show is saved to database (the API now auto-saves)
      const response = await fetch(`/api/tv/${tvId}`)
      const data = await response.json()
      
      if (data.success) {
        // Add a small delay to ensure database operations complete
        // and to show user that the TV show is being processed
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setTVShow(data.data)
        console.log('TV show loaded and saved to database:', data.data.name)
      } else {
        setError(data.error || 'Failed to fetch TV show details')
      }
    } catch (error) {
      console.error('Failed to fetch TV show details:', error)
      setError('Network error: Unable to connect to the movie database. Please check your internet connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  const checkWatchlistStatus = useCallback(async (tvId: string) => {
    if (!session) return
    
    try {
      const response = await fetch('/api/watchlist')
      const data = await response.json()
      
      if (data.success) {
        console.log('=== WATCHLIST STATUS DEBUG ===')
        console.log('TV Show ID:', tvId, 'Type:', typeof tvId)
        console.log('Watchlist data count:', data.data.length)
        
        const isInList = data.data.some((item: WatchlistItem) => {
          const idMatch = Number(item.id) === Number(tvId)
          const mediaTypeMatch = item.media_type === 'tv'
          console.log(`Checking watchlist item ${item.id}: idMatch=${idMatch}, mediaTypeMatch=${mediaTypeMatch}`)
          return idMatch && mediaTypeMatch
        })
        
        console.log('Watchlist result - Found:', isInList)
        console.log('=== END WATCHLIST DEBUG ===')
        setIsInWatchlist(isInList)
      }
    } catch (error) {
      console.error('Failed to check watchlist status:', error)
    }
  }, [session])

  const checkWatchedStatus = useCallback(async (tvId: string) => {
    if (!session) return
    
    try {
      const response = await fetch('/api/watched')
      const data = await response.json()
      
      if (data.success) {
        console.log('=== WATCHED STATUS DEBUG ===')
        console.log('TV Show ID:', tvId, 'Type:', typeof tvId)
        console.log('Watched data count:', data.data.length)
        
        const isInList = data.data.some((item: WatchedItem) => {
          const idMatch = Number(item.id) === Number(tvId)
          const mediaTypeMatch = item.media_type === 'tv'
          console.log(`Checking watched item ${item.id}: idMatch=${idMatch}, mediaTypeMatch=${mediaTypeMatch}`)
          return idMatch && mediaTypeMatch
        })
        
        console.log('Watched result - Found:', isInList)
        console.log('=== END WATCHED DEBUG ===')
        setIsWatched(isInList)
      }
    } catch (error) {
      console.error('Failed to check watched status:', error)
    }
  }, [session])

  const getImageUrl = (path: string, size = 'w500') => {
    return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
  }

  useEffect(() => {
    if (params?.id && typeof params.id === 'string') {
      fetchTVShowDetails(params.id)
    }
  }, [params?.id, fetchTVShowDetails])

  // Separate useEffect for session-dependent actions
  useEffect(() => {
    if (tvShow && session && params?.id && typeof params.id === 'string') {
      checkWatchlistStatus(params.id)
      checkWatchedStatus(params.id)
    }
  }, [tvShow, session, params?.id, checkWatchlistStatus, checkWatchedStatus])

  const formatYear = (dateString: string) => {
    if (!dateString) return 'TBA'
    return new Date(dateString).getFullYear()
  }

  const handleWatchlistToggle = async () => {
    if (!session) {
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent(window.location.href)}`)
      return
    }

    if (!tvShow) return

    try {
      if (isInWatchlist) {
        // Remove from watchlist
        const response = await fetch(`/api/watchlist?tvShowId=${tvShow.id}`, {
          method: 'DELETE',
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsInWatchlist(false)
          setNotification({message: 'Removed from watchlist', type: 'success'})
          checkWatchlistStatus(tvShow.id.toString())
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
            tvShowId: tvShow.id,
            mediaType: 'tv'
          })
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsInWatchlist(true)
          setNotification({message: 'Added to watchlist', type: 'success'})
          checkWatchlistStatus(tvShow.id.toString())
        } else if (response.status === 409 || data.alreadyExists) {
          // Handle "already in watchlist" case
          setIsInWatchlist(true)
          setNotification({message: 'Already in watchlist', type: 'success'})
          checkWatchlistStatus(tvShow.id.toString())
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

  const handleWatchedToggle = async () => {
    if (!session) {
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent(window.location.href)}`)
      return
    }

    if (!tvShow) return

    try {
      if (isWatched) {
        // Remove from watched
        const response = await fetch(`/api/watched?tvShowId=${tvShow.id}`, {
          method: 'DELETE',
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsWatched(false)
          setNotification({message: 'Removed from watched list', type: 'success'})
          checkWatchedStatus(tvShow.id.toString())
        } else {
          console.error('Failed to remove from watched list:', data.error)
          setNotification({message: data.error || 'Failed to remove from watched list', type: 'error'})
        }
      } else {
        // Add to watched
        const response = await fetch('/api/watched', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tvShowId: tvShow.id,
            mediaType: 'tv'
          })
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsWatched(true)
          setNotification({message: 'Marked as watched', type: 'success'})
          checkWatchedStatus(tvShow.id.toString())
        } else if (response.status === 409 || data.alreadyExists) {
          // Handle "already watched" case
          setIsWatched(true)
          setNotification({message: 'Already marked as watched', type: 'success'})
          checkWatchedStatus(tvShow.id.toString())
        } else {
          console.error('Failed to mark as watched:', data.error)
          setNotification({message: data.error || 'Failed to mark as watched', type: 'error'})
        }
      }
    } catch (error) {
      console.error('Watched toggle error:', error)
      setNotification({message: 'Network error. Please try again.', type: 'error'})
    }
  }

  const handleNativeShare = async () => {
    if (!tvShow) return

    const shareData = {
      title: `${tvShow.name} - FlickMate`,
      text: `Check out "${tvShow.name}" on FlickMate! ${tvShow.overview?.substring(0, 100)}${tvShow.overview && tvShow.overview.length > 100 ? '...' : ''}`,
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
      setNotification({message: 'TV show link copied to clipboard!', type: 'success'})
      setSharePopoverOpen(false)
    } catch (error) {
      console.error('Copy to clipboard failed:', error)
      setNotification({message: 'Failed to copy link. Please copy the URL manually.', type: 'error'})
    }
  }

  const handleSocialShare = (platform: string) => {
    if (!tvShow) return

    const url = encodeURIComponent(window.location.href)
    const title = encodeURIComponent(`Check out "${tvShow.name}" on FlickMate!`)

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

  const getTrailerUrl = () => {
    const trailer = tvShow?.videos?.results?.find(
      video => video.type === 'Trailer' && video.site === 'YouTube'
    )
    return trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/90 to-slate-950 flex items-center justify-center">
        <div className="text-center px-4">
          <div className="relative max-w-md mx-auto">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-3xl blur-3xl"></div>
            <div className="relative bg-gradient-to-br from-black/30 to-purple-900/20 border border-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl">
              {/* Enhanced Loading spinner */}
              <div className="relative w-20 h-20 mx-auto mb-8">
                <div className="absolute inset-0 border-4 border-purple-500/20 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-transparent border-t-purple-500 border-r-pink-500 rounded-full animate-spin"></div>
                <div className="absolute inset-2 border-2 border-transparent border-t-pink-400 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
              </div>
              
              {/* Loading message */}
              <div className="space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white via-purple-200 to-white bg-clip-text text-transparent">
                  Loading TV Show Details
                </h2>
                <p className="text-gray-300/90 text-base sm:text-lg leading-relaxed">
                  Preparing your viewing experience with detailed information, cast data, and personalized features.
                </p>
                
                {/* Enhanced Progress dots */}
                <div className="flex justify-center space-x-3 mt-8">
                  <div className="w-3 h-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse shadow-lg shadow-purple-500/50" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-3 h-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse shadow-lg shadow-purple-500/50" style={{ animationDelay: '200ms' }}></div>
                  <div className="w-3 h-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse shadow-lg shadow-purple-500/50" style={{ animationDelay: '400ms' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-white/10 rounded mb-4 w-32"></div>
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1">
                <div className="aspect-[2/3] bg-white/10 rounded-lg"></div>
              </div>
              <div className="lg:col-span-2 space-y-4">
                <div className="h-12 bg-white/10 rounded"></div>
                <div className="h-4 bg-white/10 rounded w-3/4"></div>
                <div className="h-32 bg-white/10 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <Tv className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-4">Connection Error</h1>
          <p className="text-gray-300 mb-6">{error}</p>
          <div className="space-y-3">
            <Button 
              onClick={() => fetchTVShowDetails(params?.id as string)} 
              variant="default"
              className="w-full"
            >
              Try Again
            </Button>
            <Button onClick={() => router.back()} variant="outline" className="w-full">
              Go Back
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!tvShow) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <Tv className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-4">TV Show not found</h1>
          <Button onClick={() => router.back()} variant="outline">
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  const creators = tvShow.created_by?.slice(0, 3) || 
                   tvShow.credits?.crew?.filter(person => 
                     person.job === 'Creator' || person.job === 'Executive Producer'
                   ).slice(0, 3) || []
  const mainCast = tvShow.credits?.cast?.slice(0, 12) || []
  const trailerUrl = getTrailerUrl()

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 md:top-6 md:right-6 z-50 p-3 md:p-4 rounded-lg shadow-lg max-w-xs md:max-w-sm ${
          notification.type === 'success' 
            ? 'bg-green-600 text-white' 
            : 'bg-red-600 text-white'
        } animate-in slide-in-from-top-2 duration-300`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm md:text-base">{notification.message}</span>
            <button 
              onClick={() => setNotification(null)}
              className="text-white/80 hover:text-white ml-2 text-lg font-bold leading-none"
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <div className="relative min-h-screen">
        {/* Backdrop Image */}
        {tvShow.backdropUrl && (
          <div className="absolute inset-0">
            <Image
              src={tvShow.backdropUrl}
              alt={tvShow.name}
              fill
              className="object-cover object-center"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-black/40" />
          </div>
        )}

        {/* Content */}
        <div className="relative z-10 flex min-h-screen">
          <div className="container mx-auto px-4 flex items-start justify-start pt-20 pb-8 md:pb-16" style={{ marginTop: 0, paddingTop: '5rem' }}>
            {/* Back Button */}
            <Button
              onClick={() => router.back()}
              variant="ghost"
              className="absolute top-4 left-4 md:top-6 md:left-6 z-20 bg-black/50 hover:bg-black/70 text-white border-white/20 text-sm md:text-base"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 max-w-7xl w-full">
              {/* Poster Column */}
              <div className="lg:col-span-2 flex items-start justify-center lg:justify-start order-2 lg:order-1" style={{ marginTop: 0, paddingTop: 0 }}>
                <div className="w-full max-w-xs sm:max-w-sm lg:max-w-md" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                  <Card className="bg-black/20 border-white/10 mb-4 md:mb-6" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                    <CardContent className="p-0" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                      <div className="relative aspect-[2/3] rounded-lg overflow-hidden" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                        {tvShow.posterUrl ? (
                          <Image
                            src={tvShow.posterUrl}
                            alt={tvShow.name}
                            fill
                            className="object-cover"
                            priority
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                            <Tv className="w-16 h-16 text-gray-600" />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Action Buttons */}
                  <div className="space-y-2 md:space-y-3">
                    {trailerUrl && (
                      <Button 
                        onClick={() => setShowTrailerModal(true)}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold h-10 md:h-11 text-sm md:text-base"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        <span className="hidden sm:inline">Watch </span>Trailer
                      </Button>
                    )}
                    
                    {session ? (
                      <>
                        <Button 
                          onClick={handleWatchlistToggle}
                          className="w-full bg-white text-black hover:bg-gray-200 font-semibold h-10 md:h-11 text-sm md:text-base"
                        >
                          <Bookmark className="w-4 h-4 mr-2" />
                          <span className="hidden sm:inline">{isInWatchlist ? 'Remove from' : 'Add to'} </span>
                          <span className="sm:hidden">{isInWatchlist ? 'Remove' : 'Add'}</span>
                          <span className="hidden sm:inline">Watchlist</span>
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button 
                          disabled
                          className="w-full bg-gray-600/50 text-gray-400 cursor-not-allowed font-semibold h-10 md:h-11 text-sm md:text-base opacity-60"
                        >
                          <Bookmark className="w-4 h-4 mr-2" />
                          <span className="hidden sm:inline">Add to </span>Watchlist
                        </Button>

                        <Button
                          onClick={() => signIn('google', { callbackUrl: window.location.href })}
                          className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-semibold h-10 md:h-11 text-sm md:text-base transform transition-all duration-200 hover:scale-105"
                        >
                          Sign in to get started
                        </Button>
                      </>
                    )}

                    <div className="grid grid-cols-2 gap-2 md:gap-3">
                      {session ? (
                        <Button 
                          onClick={handleWatchedToggle}
                          variant="outline" 
                          className="border-white/20 text-white hover:bg-white/10 h-10 md:h-11 text-sm md:text-base"
                        >
                          <Eye className={`w-4 h-4 mr-1 md:mr-2 ${isWatched ? 'fill-green-500 text-green-500' : ''}`} />
                          {isWatched ? 'Watched' : 'Mark as Watched'}
                        </Button>
                      ) : (
                        <Button 
                          disabled
                          variant="outline" 
                          className="border-white/20 text-gray-400 cursor-not-allowed h-10 md:h-11 text-sm md:text-base opacity-60"
                        >
                          <Eye className="w-4 h-4 mr-1 md:mr-2" />
                          <span className="hidden sm:inline">Mark as </span>Watched
                        </Button>
                      )}

                      <Popover open={sharePopoverOpen} onOpenChange={setSharePopoverOpen}>
                        <PopoverTrigger asChild>
                          <Button 
                            variant="outline" 
                            className="border-white/20 text-white hover:bg-white/10 h-10 md:h-11 text-sm md:text-base"
                          >
                            <Share2 className="w-4 h-4 mr-1 md:mr-2" />
                            Share
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent 
                          className="w-72 sm:w-80 bg-black/95 backdrop-blur-md border-white/20 text-white shadow-2xl mx-4"
                          side="bottom"
                          align="center"
                          sideOffset={8}
                        >
                          <div className="space-y-4">
                            <h4 className="font-semibold text-lg text-center border-b border-white/20 pb-3">Share &ldquo;{tvShow.name}&rdquo;</h4>
                            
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

              {/* Main Info Column */}
              <div className="lg:col-span-3 space-y-4 md:space-y-6 order-1 lg:order-2">
                {/* Title and Basic Info */}
                <div>
                  <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-2 md:mb-3 leading-tight text-center lg:text-left">
                    {tvShow.name}
                  </h1>
                  
                  {tvShow.tagline && (
                    <p className="text-base md:text-lg lg:text-xl text-gray-300 italic mb-4 md:mb-6 text-center lg:text-left">{tvShow.tagline}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 md:gap-6 text-xs sm:text-sm text-gray-300 mb-4 md:mb-6">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {formatYear(tvShow.first_air_date)} - {tvShow.status === 'Ended' ? formatYear(tvShow.last_air_date) : 'Present'}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Tv className="w-4 h-4" />
                      <span className="hidden sm:inline">
                        {tvShow.number_of_seasons} Season{tvShow.number_of_seasons > 1 ? 's' : ''}, {tvShow.number_of_episodes} Episodes
                      </span>
                      <span className="sm:hidden">
                        {tvShow.number_of_seasons}S, {tvShow.number_of_episodes}E
                      </span>
                    </div>

                    <Badge className="bg-green-600/20 text-green-400 border-green-600/50 text-xs">
                      {tvShow.status}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-center lg:justify-start gap-4 mb-4 md:mb-6">
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 md:w-6 md:h-6 fill-yellow-400 text-yellow-400" />
                      <span className="text-xl md:text-2xl font-bold">{tvShow.vote_average.toFixed(1)}</span>
                      <span className="text-gray-400 text-sm md:text-base">({tvShow.vote_count.toLocaleString()} votes)</span>
                    </div>
                  </div>
              </div>

                  {/* Genres */}
                  <div className="flex flex-wrap justify-center lg:justify-start gap-2 mb-6 md:mb-8">
                    {tvShow.genres?.map((genre) => (
                      <Badge key={genre.id} variant="secondary" className="bg-white/10 text-white border-white/20 text-xs md:text-sm">
                        {genre.name}
                      </Badge>
                    ))}
                  </div>

                  {/* Overview */}
                  <div className="mb-6 md:mb-8">
                    <h2 className="text-lg md:text-xl lg:text-2xl font-semibold text-white mb-3 md:mb-4 text-center lg:text-left">Overview</h2>
                    <p className="text-gray-300 leading-relaxed text-sm md:text-base lg:text-lg text-center lg:text-left">{tvShow.overview}</p>
                  </div>

                  {/* Creators */}
                  {creators.length > 0 && (
                    <div className="text-center lg:text-left">
                      <h3 className="text-lg md:text-xl font-semibold text-white mb-3">Created By</h3>
                      <div className="flex flex-wrap justify-center lg:justify-start gap-3 md:gap-4">
                        {creators.map((creator) => (
                          <div key={creator.id} className="text-gray-300">
                            <span className="font-medium text-sm md:text-base lg:text-lg">{creator.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

      {/* Detailed Content Sections */}
      <div className="bg-gray-900">
        <div className="container mx-auto px-4 py-8 md:py-12">
          <Tabs defaultValue="seasons" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-black/40 h-auto">
            <TabsTrigger value="seasons" className="text-xs sm:text-sm md:text-base py-2 md:py-3">
              Seasons
            </TabsTrigger>
            <TabsTrigger value="cast" className="text-xs sm:text-sm md:text-base py-2 md:py-3">
              <span className="hidden min-[480px]:inline">Cast & Crew</span>
              <span className="min-[480px]:hidden">Cast</span>
            </TabsTrigger>
            <TabsTrigger value="details" className="text-xs sm:text-sm md:text-base py-2 md:py-3">Details</TabsTrigger>
            <TabsTrigger value="reviews" className="text-xs sm:text-sm md:text-base py-2 md:py-3">Reviews</TabsTrigger>
          </TabsList>

          <TabsContent value="seasons" className="mt-4 md:mt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {tvShow.seasons && tvShow.seasons.length > 0 ? (
                tvShow.seasons
                  .filter(season => season.season_number > 0)
                  .map((season) => (
                <Card key={season.id} className="bg-black/20 border-white/10">
                  <CardContent className="p-3 md:p-4">
                    <div className="flex gap-3">
                      <div className="w-12 h-18 sm:w-16 sm:h-24 flex-shrink-0 rounded overflow-hidden bg-gray-600 relative">
                        {season.poster_path ? (
                          <Image
                            src={getImageUrl(season.poster_path, 'w185') || ''}
                            alt={season.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <Tv className="w-4 h-4 sm:w-6 sm:h-6 text-gray-400 m-auto mt-6 sm:mt-9" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-white truncate text-sm sm:text-base">{season.name}</h4>
                        <p className="text-xs sm:text-sm text-gray-400">
                          <span className="hidden sm:inline">{season.episode_count} episodes</span>
                          <span className="sm:hidden">{season.episode_count} ep</span>
                        </p>
                        {season.air_date && (
                          <p className="text-xs sm:text-sm text-gray-500">{new Date(season.air_date).getFullYear()}</p>
                        )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  ))
                ) : (
                  <div className="col-span-full text-center py-8 text-gray-400">
                    <p>No seasons information available</p>
                  </div>
                )}
              </div>
          </TabsContent>

          <TabsContent value="cast" className="mt-4 md:mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              {/* Cast */}
              <div>
                <h3 className="text-lg md:text-xl font-semibold text-white mb-3 md:mb-4">Main Cast</h3>
                <div className="space-y-2 md:space-y-3">
                  {mainCast.map((actor) => (
                    <Card key={actor.id} className="bg-black/20 border-white/10">
                      <CardContent className="p-3 md:p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden bg-gray-600 flex-shrink-0 relative">
                            {actor.profile_path ? (
                              <Image
                                src={getImageUrl(actor.profile_path, 'w185') || ''}
                                alt={actor.name}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <Users className="w-4 h-4 md:w-6 md:h-6 text-gray-400 m-auto mt-2 md:mt-3" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-white text-sm md:text-base truncate">{actor.name}</p>
                            <p className="text-xs md:text-sm text-gray-400 truncate">{actor.character}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Creators & Crew */}
              <div>
                <h3 className="text-lg md:text-xl font-semibold text-white mb-3 md:mb-4">Creators & Key Crew</h3>
                <div className="space-y-2 md:space-y-3">
                  {creators.map((person, index) => (
                    <Card key={`${person.id}-${index}`} className="bg-black/20 border-white/10">
                      <CardContent className="p-3 md:p-4">
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-white text-sm md:text-base truncate">{person.name}</p>
                            <p className="text-xs md:text-sm text-gray-400">Creator</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="details" className="mt-4 md:mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              <Card className="bg-black/20 border-white/10">
                <CardContent className="p-4 md:p-6">
                  <h3 className="text-lg md:text-xl font-semibold text-white mb-3 md:mb-4">Show Info</h3>
                  <div className="space-y-2 md:space-y-3">
                    <div className="flex justify-between text-sm md:text-base">
                      <span className="text-gray-400">Status</span>
                      <span className="text-white">{tvShow.status}</span>
                    </div>
                    {tvShow.first_air_date && (
                      <div className="flex justify-between text-sm md:text-base">
                        <span className="text-gray-400">First Air Date</span>
                        <span className="text-white text-right">{new Date(tvShow.first_air_date).toLocaleDateString()}</span>
                      </div>
                    )}
                    {tvShow.last_air_date && (
                      <div className="flex justify-between text-sm md:text-base">
                        <span className="text-gray-400">Last Air Date</span>
                        <span className="text-white text-right">{new Date(tvShow.last_air_date).toLocaleDateString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm md:text-base">
                      <span className="text-gray-400">Seasons</span>
                      <span className="text-white">{tvShow.number_of_seasons}</span>
                    </div>
                    <div className="flex justify-between text-sm md:text-base">
                      <span className="text-gray-400">Episodes</span>
                      <span className="text-white">{tvShow.number_of_episodes}</span>
                    </div>
                    {tvShow.vote_average && (
                      <div className="flex justify-between text-sm md:text-base">
                        <span className="text-gray-400">Rating</span>
                        <span className="text-white">{tvShow.vote_average.toFixed(1)}/10</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-black/20 border-white/10">
                <CardContent className="p-4 md:p-6">
                  <h3 className="text-lg md:text-xl font-semibold text-white mb-3 md:mb-4">Networks</h3>
                  <div className="space-y-2 md:space-y-3">
                    {tvShow.networks.slice(0, 5).map((network) => (
                      <div key={network.id} className="flex items-center gap-2 md:gap-3">
                        {network.logo_path && (
                          <div className="w-6 h-6 md:w-8 md:h-8 relative flex-shrink-0">
                            <Image
                              src={getImageUrl(network.logo_path, 'w185') || ''}
                              alt={network.name}
                              fill
                              className="object-contain"
                            />
                          </div>
                        )}
                        <span className="text-gray-300 text-sm md:text-base truncate">{network.name}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="reviews" className="mt-6">
            <Reviews 
              tvShowId={tvShow.id.toString()} 
              contentType="tv" 
              contentTitle={tvShow.name}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>

      {/* Trailer Modal */}
      <Dialog open={showTrailerModal} onOpenChange={setShowTrailerModal}>
        <DialogContent className="max-w-4xl w-[95vw] sm:w-[90vw] md:w-full p-0 bg-black border-gray-800 max-h-[90vh] overflow-hidden">
          <DialogHeader className="p-3 md:p-4 pb-2 flex-shrink-0">
            <DialogTitle className="text-white text-base md:text-lg text-center md:text-left">
              <span className="hidden sm:inline">{tvShow?.name} - Trailer</span>
              <span className="sm:hidden">Trailer</span>
            </DialogTitle>
          </DialogHeader>
          <div className="aspect-video w-full">
            {trailerUrl && (
              <iframe
                src={trailerUrl.replace('watch?v=', 'embed/')}
                title={`${tvShow?.name} Trailer`}
                className="w-full h-full rounded-b-lg"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}