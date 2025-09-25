'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { 
  Star, 
  Calendar, 
  Tv, 
  Users, 
  Heart,
  Bookmark,
  Share2,
  Play,
  ArrowLeft,
  Globe,
  Film,
  Award,
  PlayCircle,
  User,
  ChevronRight,
  Info
} from 'lucide-react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'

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

export default function TVShowDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const [tvShow, setTVShow] = useState<TVShowDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isInWatchlist, setIsInWatchlist] = useState(false)
  const [isFavorite, setIsFavorite] = useState(false)
  const [selectedSeason, setSelectedSeason] = useState<number>(1)
  const [showTrailerModal, setShowTrailerModal] = useState(false)
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null)

  useEffect(() => {
    if (params?.id) {
      fetchTVShowDetails(params.id as string)
    }
  }, [params?.id])

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [notification])

  const fetchTVShowDetails = async (tvId: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/tv/${tvId}`)
      const data = await response.json()
      
      if (data.success) {
        setTVShow(data.data)
        setSelectedSeason(data.data.seasons?.find((s: any) => s.season_number > 0)?.season_number || 1)
        
        // Check if TV show is in user's watchlist and favorites
        if (session) {
          checkWatchlistStatus(tvId)
          checkFavoriteStatus(tvId)
        }
      } else {
        setError(data.error || 'Failed to fetch TV show details')
      }
    } catch (error) {
      console.error('Failed to fetch TV show details:', error)
      setError('Network error: Unable to connect to the movie database. Please check your internet connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  const checkWatchlistStatus = async (tvId: string) => {
    if (!tvShow || !session) return
    
    try {
      const response = await fetch('/api/watchlist')
      const data = await response.json()
      
      if (data.success) {
        console.log('=== WATCHLIST STATUS DEBUG ===')
        console.log('TV Show ID:', tvId, 'Type:', typeof tvId)
        console.log('Watchlist data count:', data.data.length)
        
        const isInList = data.data.some((item: any) => {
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
  }

  const checkFavoriteStatus = async (tvId: string) => {
    if (!tvShow || !session) return
    
    try {
      const response = await fetch('/api/favorites')
      const data = await response.json()
      
      if (data.success) {
        console.log('=== FAVORITES STATUS DEBUG ===')
        console.log('TV Show ID:', tvId, 'Type:', typeof tvId)
        console.log('Favorites data count:', data.data.length)
        
        const isInList = data.data.some((item: any) => {
          const idMatch = Number(item.id) === Number(tvId)
          const mediaTypeMatch = item.media_type === 'tv'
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



  const formatDate = (dateString: string) => {
    if (!dateString) return 'TBA'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatYear = (dateString: string) => {
    if (!dateString) return 'TBA'
    return new Date(dateString).getFullYear()
  }

  const handleWatchlistToggle = async () => {
    if (!session) {
      router.push('/auth/signin')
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

  const handleFavoriteToggle = async () => {
    if (!session) {
      router.push('/auth/signin')
      return
    }

    if (!tvShow) return

    try {
      if (isFavorite) {
        // Remove from favorites
        const response = await fetch(`/api/favorites?tvShowId=${tvShow.id}`, {
          method: 'DELETE',
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsFavorite(false)
          setNotification({message: 'Removed from favorites', type: 'success'})
          checkFavoriteStatus(tvShow.id.toString())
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
            tvShowId: tvShow.id,
            mediaType: 'tv'
          })
        })
        
        const data = await response.json()
        
        if (response.ok && data.success) {
          setIsFavorite(true)
          setNotification({message: 'Added to favorites', type: 'success'})
          checkFavoriteStatus(tvShow.id.toString())
        } else if (response.status === 409 || data.alreadyExists) {
          // Handle "already in favorites" case
          setIsFavorite(true)
          setNotification({message: 'Already in favorites', type: 'success'})
          checkFavoriteStatus(tvShow.id.toString())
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

  const handleShare = async () => {
    if (navigator.share && tvShow) {
      try {
        await navigator.share({
          title: tvShow.name,
          text: tvShow.overview,
          url: window.location.href,
        })
      } catch (error) {
        navigator.clipboard.writeText(window.location.href)
      }
    } else {
      navigator.clipboard.writeText(window.location.href)
    }
  }

  const getTrailerUrl = () => {
    const trailer = tvShow?.videos?.results?.find(
      video => video.type === 'Trailer' && video.site === 'YouTube'
    )
    return trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null
  }

  const currentSeasonDetails = tvShow?.seasonsDetails?.find(
    season => season.season_number === selectedSeason
  )

  if (loading) {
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
        <div className={`fixed top-6 right-6 z-50 p-4 rounded-lg shadow-lg ${
          notification.type === 'success' 
            ? 'bg-green-600 text-white' 
            : 'bg-red-600 text-white'
        }`}>
          {notification.message}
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
          <div className="container mx-auto px-4 flex items-start justify-start pt-20 pb-16" style={{ marginTop: 0, paddingTop: '5rem' }}>
            {/* Back Button */}
            <Button
              onClick={() => router.back()}
              variant="ghost"
              className="absolute top-6 left-6 z-20 bg-black/50 hover:bg-black/70 text-white border-white/20"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>

            <div className="grid lg:grid-cols-5 gap-8 max-w-7xl w-full">
              {/* Poster Column */}
              <div className="lg:col-span-2 flex items-start" style={{ marginTop: 0, paddingTop: 0 }}>
                <div className="w-full max-w-md" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
                  <Card className="bg-black/20 border-white/10 mb-6" style={{ margin: 0, padding: 0, marginTop: 0, paddingTop: 0 }}>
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
                  <div className="space-y-3">
                    {trailerUrl && (
                      <Button 
                        onClick={() => setShowTrailerModal(true)}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Watch Trailer
                      </Button>
                    )}
                    
                    <Button 
                      onClick={handleWatchlistToggle}
                      className="w-full bg-white text-black hover:bg-gray-200 font-semibold"
                    >
                      <Bookmark className="w-4 h-4 mr-2" />
                      {isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                    </Button>

                    <div className="grid grid-cols-2 gap-3">
                      <Button 
                        onClick={handleFavoriteToggle}
                        variant="outline" 
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        <Heart className={`w-4 h-4 mr-2 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`} />
                        {isFavorite ? 'Liked' : 'Like'}
                      </Button>

                      <Button 
                        onClick={handleShare}
                        variant="outline" 
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        <Share2 className="w-4 h-4 mr-2" />
                        Share
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Info Column */}
              <div className="lg:col-span-3 space-y-6">
                {/* Title and Basic Info */}
                <div>
                  <h1 className="text-5xl font-bold text-white mb-3 leading-tight">
                    {tvShow.name}
                  </h1>
                  
                  {tvShow.tagline && (
                    <p className="text-xl text-gray-300 italic mb-6">{tvShow.tagline}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-6 text-sm text-gray-300 mb-6">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {formatYear(tvShow.first_air_date)} - {tvShow.status === 'Ended' ? formatYear(tvShow.last_air_date) : 'Present'}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Tv className="w-4 h-4" />
                      <span>
                        {tvShow.number_of_seasons} Season{tvShow.number_of_seasons > 1 ? 's' : ''}, {tvShow.number_of_episodes} Episodes
                      </span>
                    </div>

                    <Badge className="bg-green-600/20 text-green-400 border-green-600/50">
                      {tvShow.status}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-4 mb-6">
                    <div className="flex items-center gap-2">
                      <Star className="w-6 h-6 fill-yellow-400 text-yellow-400" />
                      <span className="text-2xl font-bold">{tvShow.vote_average.toFixed(1)}</span>
                      <span className="text-gray-400">({tvShow.vote_count.toLocaleString()} votes)</span>
                    </div>
                  </div>
              </div>

                  {/* Genres */}
                  <div className="flex flex-wrap gap-2 mb-8">
                    {tvShow.genres?.map((genre) => (
                      <Badge key={genre.id} variant="secondary" className="bg-white/10 text-white border-white/20">
                        {genre.name}
                      </Badge>
                    ))}
                  </div>

                  {/* Overview */}
                  <div className="mb-8">
                    <h2 className="text-2xl font-semibold text-white mb-4">Overview</h2>
                    <p className="text-gray-300 leading-relaxed text-lg">{tvShow.overview}</p>
                  </div>

                  {/* Creators */}
                  {creators.length > 0 && (
                    <div>
                      <h3 className="text-xl font-semibold text-white mb-3">Created By</h3>
                      <div className="flex flex-wrap gap-4">
                        {creators.map((creator) => (
                          <div key={creator.id} className="text-gray-300">
                            <span className="font-medium text-lg">{creator.name}</span>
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
        <div className="container mx-auto px-4 py-12">
          <Tabs defaultValue="seasons" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-black/40">
            <TabsTrigger value="seasons">Seasons</TabsTrigger>
            <TabsTrigger value="cast">Cast & Crew</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
          </TabsList>

          <TabsContent value="seasons" className="mt-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tvShow.seasons && tvShow.seasons.length > 0 ? (
                tvShow.seasons
                  .filter(season => season.season_number > 0)
                  .map((season) => (
                <Card key={season.id} className="bg-black/20 border-white/10">
                  <CardContent className="p-4">
                    <div className="flex gap-3">
                      <div className="w-16 h-24 flex-shrink-0 rounded overflow-hidden bg-gray-600">
                        {season.poster_path ? (
                          <img
                            src={getImageUrl(season.poster_path, 'w185') || ''}
                            alt={season.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Tv className="w-6 h-6 text-gray-400 m-auto mt-9" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-white truncate">{season.name}</h4>
                        <p className="text-sm text-gray-400">{season.episode_count} episodes</p>
                        {season.air_date && (
                          <p className="text-sm text-gray-500">{new Date(season.air_date).getFullYear()}</p>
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

          <TabsContent value="cast" className="mt-6">
            <div className="grid md:grid-cols-2 gap-8">
              {/* Cast */}
              <div>
                <h3 className="text-xl font-semibold text-white mb-4">Main Cast</h3>
                <div className="space-y-3">
                  {mainCast.map((actor) => (
                    <Card key={actor.id} className="bg-black/20 border-white/10">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-600 flex-shrink-0">
                            {actor.profile_path ? (
                              <img
                                src={getImageUrl(actor.profile_path, 'w185') || ''}
                                alt={actor.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Users className="w-6 h-6 text-gray-400 m-auto mt-3" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-white">{actor.name}</p>
                            <p className="text-sm text-gray-400">{actor.character}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Creators & Crew */}
              <div>
                <h3 className="text-xl font-semibold text-white mb-4">Creators & Key Crew</h3>
                <div className="space-y-3">
                  {creators.map((person, index) => (
                    <Card key={`${person.id}-${index}`} className="bg-black/20 border-white/10">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-white">{person.name}</p>
                            <p className="text-sm text-gray-400">Creator</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="details" className="mt-6">
            <div className="grid md:grid-cols-2 gap-8">
              <Card className="bg-black/20 border-white/10">
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Show Info</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Status</span>
                      <span className="text-white">{tvShow.status}</span>
                    </div>
                    {tvShow.first_air_date && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">First Air Date</span>
                        <span className="text-white">{new Date(tvShow.first_air_date).toLocaleDateString()}</span>
                      </div>
                    )}
                    {tvShow.last_air_date && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Last Air Date</span>
                        <span className="text-white">{new Date(tvShow.last_air_date).toLocaleDateString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-400">Seasons</span>
                      <span className="text-white">{tvShow.number_of_seasons}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Episodes</span>
                      <span className="text-white">{tvShow.number_of_episodes}</span>
                    </div>
                    {tvShow.vote_average && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Rating</span>
                        <span className="text-white">{tvShow.vote_average.toFixed(1)}/10</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-black/20 border-white/10">
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Networks</h3>
                  <div className="space-y-3">
                    {tvShow.networks.slice(0, 5).map((network) => (
                      <div key={network.id} className="flex items-center gap-3">
                        {network.logo_path && (
                          <img
                            src={getImageUrl(network.logo_path, 'w185') || ''}
                            alt={network.name}
                            className="w-8 h-8 object-contain"
                          />
                        )}
                        <span className="text-gray-300">{network.name}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="reviews" className="mt-6">
            <Card className="bg-black/20 border-white/10">
              <CardContent className="p-6 text-center">
                <h3 className="text-xl font-semibold text-white mb-4">Reviews</h3>
                <p className="text-gray-400 mb-4">Review system coming soon!</p>
                <p className="text-sm text-gray-500">
                  This feature will allow users to read and write reviews for movies and TV shows.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>

      {/* Trailer Modal */}
      <Dialog open={showTrailerModal} onOpenChange={setShowTrailerModal}>
        <DialogContent className="max-w-4xl w-full p-0 bg-black border-gray-800">
          <DialogHeader className="p-4 pb-2">
            <DialogTitle className="text-white text-lg">
              {tvShow?.name} - Trailer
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