'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { 
  Sparkles, 
  Heart,  
  Clock, 
  Users, 
  Star,
  Film,
  Tv,
  ArrowRight,
  RotateCcw,
  Play
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

interface MatchmakerPreferences {
  runtime: number[]
  rating: number[]
  includeMovies: boolean
  includeTVShows: boolean
  withFriends: boolean
  recentOnly: boolean
  familyFriendly: boolean
  subtitle: string
  vibe: string
}

interface MovieMatch {
  title: string
  year?: number
  rating: number
  genre: string
  reason: string
  matchScore: number
  runtime?: number
  tmdbData?: {
    id: number
    title: string
    overview: string
    poster_path?: string
    vote_average: number
    release_date: string
    media_type: 'movie' | 'tv'
    runtime?: number
  }
}

interface RecommendationData {
  title: string
  year?: number
  genre: string
  reason: string
  confidence: number
  tmdbData?: {
    id: number
    title: string
    overview: string
    poster_path?: string
    vote_average: number
    release_date: string
    media_type: 'movie' | 'tv'
    runtime?: number
  }
}

const vibes = [
  { id: 'chill', label: 'Chill & Relaxing', emoji: '😌' },
  { id: 'intense', label: 'Intense & Gripping', emoji: '😤' },
  { id: 'funny', label: 'Funny & Light', emoji: '😂' },
  { id: 'emotional', label: 'Emotional & Deep', emoji: '😢' },
  { id: 'thrilling', label: 'Thrilling & Suspenseful', emoji: '😱' },
  { id: 'romantic', label: 'Romantic & Sweet', emoji: '🥰' },
  { id: 'smart', label: 'Smart & Thoughtful', emoji: '🤔' },
  { id: 'action', label: 'Action & Fast-Paced', emoji: '💥' }
]

export default function MovieMatchmaker() {
  const [preferences, setPreferences] = useState<MatchmakerPreferences>({
    runtime: [90, 150],
    rating: [6.0, 10.0],
    includeMovies: true,
    includeTVShows: false,
    withFriends: false,
    recentOnly: false,
    familyFriendly: false,
    subtitle: '',
    vibe: ''
  })

  const [matches, setMatches] = useState<MovieMatch[]>([])
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)

  const findMatches = async () => {
    setLoading(true)
    try {
      const searchRequest = {
        specificRequest: buildSearchQuery(),
        userPreferences: {
          minRating: preferences.rating[0],
          maxRating: preferences.rating[1],
          minRuntime: preferences.runtime[0],
          maxRuntime: preferences.runtime[1],
          includeMovies: preferences.includeMovies,
          includeTVShows: preferences.includeTVShows,
          recentOnly: preferences.recentOnly,
          familyFriendly: preferences.familyFriendly
        },
        contextualInfo: {
          watchingWith: preferences.withFriends ? 'friends' : 'alone',
          vibe: preferences.vibe
        }
      }

      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(searchRequest)
      })

      const data = await response.json()
      
      if (data.success) {
        const movieMatches: MovieMatch[] = data.data.recommendations.map((rec: RecommendationData) => ({
          title: rec.title,
          year: rec.year,
          rating: rec.tmdbData?.vote_average || 0,
          genre: rec.genre,
          reason: rec.reason,
          matchScore: rec.confidence,
          runtime: rec.tmdbData?.runtime,
          tmdbData: rec.tmdbData
        }))
        setMatches(movieMatches)
        setStep(3)
      }
    } catch (error) {
      console.error('Failed to find matches:', error)
    } finally {
      setLoading(false)
    }
  }

  const buildSearchQuery = () => {
    const parts = []
    
    if (preferences.subtitle) {
      parts.push(preferences.subtitle)
    }
    
    if (preferences.vibe) {
      const selectedVibe = vibes.find(v => v.id === preferences.vibe)
      if (selectedVibe) {
        parts.push(`something ${selectedVibe.label.toLowerCase()}`)
      }
    }

    if (preferences.withFriends) {
      parts.push('good for watching with friends')
    }

    if (preferences.familyFriendly) {
      parts.push('family-friendly')
    }

    if (preferences.recentOnly) {
      parts.push('recent releases')
    }

    parts.push(`rated between ${preferences.rating[0]} and ${preferences.rating[1]} stars`)
    parts.push(`runtime between ${preferences.runtime[0]} and ${preferences.runtime[1]} minutes`)

    return parts.join(', ')
  }

  const resetMatchmaker = () => {
    setStep(1)
    setMatches([])
    setPreferences({
      runtime: [90, 150],
      rating: [6.0, 10.0],
      includeMovies: true,
      includeTVShows: false,
      withFriends: false,
      recentOnly: false,
      familyFriendly: false,
      subtitle: '',
      vibe: ''
    })
  }

  const getImageUrl = (path: string) => {
    return path ? `https://image.tmdb.org/t/p/w500${path}` : null
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6">
      <div className="text-center mb-6 sm:mb-8">
        <div className="flex items-center justify-center gap-2 sm:gap-3 mb-3 sm:mb-4">
          <Heart className="w-6 h-6 sm:w-8 sm:h-8 text-flickmate-red flex-shrink-0" />
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-flickmate leading-tight">
            Movie Matchmaker
          </h2>
          <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-flickmate-red flex-shrink-0" />
        </div>
        <p className="text-sm sm:text-base text-flickmate-secondary px-4 sm:px-0">
          Answer a few questions and let our AI find your perfect match
        </p>
      </div>

      {step === 1 && (
        <Card className="card-flickmate">
          <CardHeader className="pb-4 sm:pb-6">
            <CardTitle className="text-flickmate text-center text-lg sm:text-xl md:text-2xl">
              Step 1: What are you looking for?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 sm:space-y-6">
            <div>
              <Label htmlFor="subtitle" className="text-flickmate font-medium text-sm sm:text-base">
                Describe what you want to watch (optional)
              </Label>
              <Input
                id="subtitle"
                placeholder="e.g., 'a mind-bending thriller' or 'something cozy and romantic'"
                value={preferences.subtitle}
                onChange={(e) => setPreferences(prev => ({ ...prev, subtitle: e.target.value }))}
                className="mt-2 bg-flickmate-tertiary border-flickmate text-flickmate placeholder:text-flickmate-muted focus:border-flickmate-red transition-colors flat text-sm sm:text-base py-2.5 sm:py-3"
              />
            </div>

            <div>
              <Label className="text-flickmate font-medium mb-3 sm:mb-4 block text-sm sm:text-base">What&apos;s your vibe?</Label>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
                {vibes.map((vibe) => (
                  <Button
                    key={vibe.id}
                    variant={preferences.vibe === vibe.id ? "default" : "outline"}
                    className={`h-auto p-2 sm:p-3 flex flex-col gap-1 sm:gap-2 text-xs sm:text-sm transition-colors flat ${
                      preferences.vibe === vibe.id 
                        ? 'bg-flickmate-red text-white hover:bg-flickmate-red-hover' 
                        : 'btn-flickmate-secondary'
                    }`}
                    onClick={() => setPreferences(prev => ({ ...prev, vibe: vibe.id }))}
                  >
                    <span className="text-base sm:text-lg">{vibe.emoji}</span>
                    <span className="text-center leading-tight">{vibe.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
              <div className="flex items-center space-x-2 flex-1">
                <Switch
                  id="movies"
                  checked={preferences.includeMovies}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, includeMovies: checked }))
                  }
                />
                <Label htmlFor="movies" className="text-flickmate flex items-center gap-2 text-sm sm:text-base">
                  <Film className="w-4 h-4" />
                  Movies
                </Label>
              </div>
              <div className="flex items-center space-x-2 flex-1">
                <Switch
                  id="tv"
                  checked={preferences.includeTVShows}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, includeTVShows: checked }))
                  }
                />
                <Label htmlFor="tv" className="text-flickmate flex items-center gap-2 text-sm sm:text-base">
                  <Tv className="w-4 h-4" />
                  TV Shows
                </Label>
              </div>
            </div>

            <Button 
              onClick={() => setStep(2)} 
              className="w-full btn-flickmate-primary py-3 sm:py-4 text-sm sm:text-base font-semibold transition-colors"
              disabled={!preferences.includeMovies && !preferences.includeTVShows}
            >
              Next: Preferences
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card className="card-flickmate">
          <CardHeader className="pb-4 sm:pb-6">
            <CardTitle className="text-flickmate text-center text-lg sm:text-xl md:text-2xl">
              Step 2: Fine-tune your preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 sm:space-y-8">
            <div>
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <Label className="text-flickmate font-medium flex items-center gap-2 text-sm sm:text-base">
                  <Clock className="w-4 h-4" />
                  Runtime (minutes)
                </Label>
                <span className="text-flickmate-secondary text-xs sm:text-sm">
                  {preferences.runtime[0]} - {preferences.runtime[1]} min
                </span>
              </div>
              <Slider
                value={preferences.runtime}
                onValueChange={(value) => setPreferences(prev => ({ ...prev, runtime: value }))}
                max={240}
                min={60}
                step={15}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <Label className="text-flickmate font-medium flex items-center gap-2 text-sm sm:text-base">
                  <Star className="w-4 h-4" />
                  Rating Range
                </Label>
                <span className="text-flickmate-secondary text-xs sm:text-sm">
                  {preferences.rating[0]} - {preferences.rating[1]} stars
                </span>
              </div>
              <Slider
                value={preferences.rating}
                onValueChange={(value) => setPreferences(prev => ({ ...prev, rating: value }))}
                max={10}
                min={1}
                step={0.5}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="flex items-center justify-between p-3 sm:p-4 rounded-lg bg-flickmate-tertiary border border-flickmate flat">
                <Label htmlFor="friends" className="text-flickmate flex items-center gap-2 text-sm sm:text-base">
                  <Users className="w-4 h-4" />
                  <span className="hidden sm:inline">Watching with friends</span>
                  <span className="sm:hidden">With friends</span>
                </Label>
                <Switch
                  id="friends"
                  checked={preferences.withFriends}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, withFriends: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between p-3 sm:p-4 rounded-lg bg-flickmate-tertiary border border-flickmate flat">
                <Label htmlFor="recent" className="text-flickmate text-sm sm:text-base">
                  <span className="hidden sm:inline">Recent releases only</span>
                  <span className="sm:hidden">Recent only</span>
                </Label>
                <Switch
                  id="recent"
                  checked={preferences.recentOnly}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, recentOnly: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between p-3 sm:p-4 rounded-lg bg-flickmate-tertiary border border-flickmate flat sm:col-span-2">
                <Label htmlFor="family" className="text-flickmate text-sm sm:text-base">
                  Family-friendly content
                </Label>
                <Switch
                  id="family"
                  checked={preferences.familyFriendly}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, familyFriendly: checked }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <Button 
                onClick={() => setStep(1)} 
                variant="outline"
                className="btn-flickmate-secondary py-3 sm:py-4 text-sm sm:text-base flex-1 order-2 sm:order-1"
              >
                Back
              </Button>
              <Button 
                onClick={findMatches} 
                className="btn-flickmate-primary py-3 sm:py-4 text-sm sm:text-base font-semibold flex-1 order-1 sm:order-2 transition-colors"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                    <span className="hidden sm:inline">Finding matches...</span>
                    <span className="sm:hidden">Finding...</span>
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">Find My Perfect Match</span>
                    <span className="sm:hidden">Find Matches</span>
                    <Heart className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <div className="space-y-4 sm:space-y-6">
          <Card className="card-flickmate">
            <CardHeader className="pb-4 sm:pb-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <CardTitle className="text-flickmate flex items-center gap-2 text-lg sm:text-xl md:text-2xl">
                  <Sparkles className="w-5 h-5 text-flickmate-red flex-shrink-0" />
                  <span>Your Perfect Matches</span>
                </CardTitle>
                <Button 
                  onClick={resetMatchmaker} 
                  variant="outline"
                  size="sm"
                  className="btn-flickmate-secondary self-start sm:self-auto text-xs sm:text-sm"
                >
                  <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                  <span className="hidden sm:inline">Start Over</span>
                  <span className="sm:hidden">Reset</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-flickmate-secondary text-xs sm:text-sm mb-4 break-words">
                Based on: &quot;{buildSearchQuery()}&quot;
              </p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
            {matches.map((match, index) => (
              <Card key={index} className="card-flickmate hover:bg-flickmate-tertiary hover:border-flickmate-text-muted transition-all duration-300 overflow-hidden group hover:scale-105">
                <Link 
                  href={match.tmdbData ? 
                    (match.tmdbData.media_type === 'tv' ? `/tv/${match.tmdbData.id}` : `/movies/${match.tmdbData.id}`) :
                    '#'
                  }
                  className="block"
                >
                  <div className="aspect-[2/3] relative overflow-hidden">
                    {match.tmdbData?.poster_path ? (
                      <Image
                        src={getImageUrl(match.tmdbData.poster_path) || ''}
                        alt={match.title}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-300"
                        sizes="(max-width: 480px) 50vw, (max-width: 768px) 50vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      />
                    ) : (
                      <div className="w-full h-full bg-flickmate-tertiary flex items-center justify-center">
                        <Film className="w-12 h-12 sm:w-16 sm:h-16 text-flickmate-muted" />
                      </div>
                    )}
                    <div className="absolute top-2 sm:top-3 right-2 sm:right-3">
                      <Badge className="bg-flickmate-red text-white text-xs px-1.5 py-0.5 sm:px-2 sm:py-1 flat">
                        {match.matchScore}% match
                      </Badge>
                    </div>
                    <div className="absolute bottom-2 sm:bottom-3 right-2 sm:right-3">
                      <Badge className="bg-flickmate/80 text-white text-xs px-1.5 py-0.5 sm:px-2 sm:py-1 flat">
                        <Star className="w-2 h-2 sm:w-3 sm:h-3 fill-current mr-1" />
                        {match.rating.toFixed(1)}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-3 sm:p-4">
                    <h3 className="font-semibold text-flickmate mb-1 sm:mb-2 text-sm sm:text-base line-clamp-2 leading-tight">
                      {match.title} {match.year && `(${match.year})`}
                    </h3>
                    <div className="flex items-center justify-between mb-2 sm:mb-3 gap-1">
                      <Badge variant="secondary" className="bg-flickmate-tertiary text-flickmate-secondary text-xs px-1.5 py-0.5 truncate max-w-16 sm:max-w-20 flat">
                        {match.genre}
                      </Badge>
                      {match.runtime && (
                        <span className="text-xs text-flickmate-muted flex items-center gap-1 flex-shrink-0">
                          <Clock className="w-2 h-2 sm:w-3 sm:h-3" />
                          <span className="hidden sm:inline">{match.runtime}m</span>
                          <span className="sm:hidden">{Math.round(match.runtime/60)}h</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-flickmate-secondary line-clamp-2 sm:line-clamp-3 mb-3 leading-relaxed">
                      {match.reason}
                    </p>
                    <div className="flex items-center justify-center">
                      <Button size="sm" className="w-full btn-flickmate-primary text-xs sm:text-sm py-2 sm:py-2.5 transition-colors">
                        <Play className="w-3 h-3 mr-1 sm:mr-2" />
                        <span className="hidden sm:inline">View Details</span>
                        <span className="sm:hidden">View</span>
                      </Button>
                    </div>
                  </CardContent>
                </Link>
              </Card>
            ))}
          </div>

          {matches.length === 0 && !loading && (
            <div className="text-center py-6 sm:py-8 px-4">
              <Heart className="w-12 h-12 sm:w-16 sm:h-16 text-flickmate-muted mx-auto mb-3 sm:mb-4" />
              <h3 className="text-lg sm:text-xl font-semibold text-flickmate mb-2">No matches found</h3>
              <p className="text-flickmate-muted mb-4 sm:mb-6 text-sm sm:text-base max-w-md mx-auto">
                Try adjusting your preferences and search again
              </p>
              <Button onClick={resetMatchmaker} className="btn-flickmate-primary">
                Try Different Preferences
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}