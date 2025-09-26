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
  { id: 'smart', label: 'Smart & Thought-provoking', emoji: '🤔' },
  { id: 'action', label: 'Action-packed & Fast', emoji: '💥' }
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
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-4">
          <Heart className="w-8 h-8 text-pink-400" />
          <h2 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
            Movie Matchmaker
          </h2>
          <Sparkles className="w-8 h-8 text-purple-400" />
        </div>
        <p className="text-gray-300">
          Answer a few questions and let our AI find your perfect match
        </p>
      </div>

      {step === 1 && (
        <Card className="bg-black/20 border-white/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white text-center">
              Step 1: What are you looking for?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="subtitle" className="text-white font-medium">
                Describe what you want to watch (optional)
              </Label>
              <Input
                id="subtitle"
                placeholder="e.g., 'a mind-bending thriller' or 'something cozy and romantic'"
                value={preferences.subtitle}
                onChange={(e) => setPreferences(prev => ({ ...prev, subtitle: e.target.value }))}
                className="mt-2 bg-black/20 border-white/20 text-white placeholder:text-gray-400"
              />
            </div>

            <div>
              <Label className="text-white font-medium mb-4 block">What&apos;s your vibe?</Label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {vibes.map((vibe) => (
                  <Button
                    key={vibe.id}
                    variant={preferences.vibe === vibe.id ? "default" : "outline"}
                    className={`h-auto p-3 flex flex-col gap-1 border-white/20 ${
                      preferences.vibe === vibe.id 
                        ? 'bg-purple-600 hover:bg-purple-700' 
                        : 'hover:bg-white/10'
                    }`}
                    onClick={() => setPreferences(prev => ({ ...prev, vibe: vibe.id }))}
                  >
                    <span className="text-lg">{vibe.emoji}</span>
                    <span className="text-xs text-center leading-tight">{vibe.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <div className="flex items-center space-x-2">
                <Switch
                  id="movies"
                  checked={preferences.includeMovies}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, includeMovies: checked }))
                  }
                />
                <Label htmlFor="movies" className="text-white flex items-center gap-2">
                  <Film className="w-4 h-4" />
                  Movies
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="tv"
                  checked={preferences.includeTVShows}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, includeTVShows: checked }))
                  }
                />
                <Label htmlFor="tv" className="text-white flex items-center gap-2">
                  <Tv className="w-4 h-4" />
                  TV Shows
                </Label>
              </div>
            </div>

            <Button 
              onClick={() => setStep(2)} 
              className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
              disabled={!preferences.includeMovies && !preferences.includeTVShows}
            >
              Next: Preferences
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card className="bg-black/20 border-white/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white text-center">
              Step 2: Fine-tune your preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            <div>
              <div className="flex items-center justify-between mb-4">
                <Label className="text-white font-medium flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Runtime (minutes)
                </Label>
                <span className="text-gray-300 text-sm">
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
              <div className="flex items-center justify-between mb-4">
                <Label className="text-white font-medium flex items-center gap-2">
                  <Star className="w-4 h-4" />
                  Minimum Rating
                </Label>
                <span className="text-gray-300 text-sm">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-black/20 border border-white/10">
                <Label htmlFor="friends" className="text-white flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Watching with friends
                </Label>
                <Switch
                  id="friends"
                  checked={preferences.withFriends}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, withFriends: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-black/20 border border-white/10">
                <Label htmlFor="recent" className="text-white">
                  Recent releases only
                </Label>
                <Switch
                  id="recent"
                  checked={preferences.recentOnly}
                  onCheckedChange={(checked) => 
                    setPreferences(prev => ({ ...prev, recentOnly: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-black/20 border border-white/10">
                <Label htmlFor="family" className="text-white">
                  Family-friendly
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

            <div className="flex gap-4">
              <Button 
                onClick={() => setStep(1)} 
                variant="outline"
                className="flex-1 border-white/20 text-white hover:bg-white/10"
              >
                Back
              </Button>
              <Button 
                onClick={findMatches} 
                className="flex-1 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                    Finding matches...
                  </>
                ) : (
                  <>
                    Find My Perfect Match
                    <Heart className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <Card className="bg-black/20 border-white/20 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  Your Perfect Matches
                </CardTitle>
                <Button 
                  onClick={resetMatchmaker} 
                  variant="outline"
                  size="sm"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Start Over
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-300 mb-4">
                Based on: &quot;{buildSearchQuery()}&quot;
              </p>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matches.map((match, index) => (
              <Card key={index} className="bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group">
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
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 flex items-center justify-center">
                        <Film className="w-16 h-16 text-white/50" />
                      </div>
                    )}
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-pink-500 text-white">
                        {match.matchScore}% match
                      </Badge>
                    </div>
                    <div className="absolute bottom-3 right-3">
                      <Badge className="bg-black/70 text-white">
                        <Star className="w-3 h-3 fill-current mr-1" />
                        {match.rating.toFixed(1)}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-white mb-1 truncate">
                      {match.title} {match.year && `(${match.year})`}
                    </h3>
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="secondary" className="bg-purple-500/20 text-purple-300 text-xs">
                        {match.genre}
                      </Badge>
                      {match.runtime && (
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {match.runtime}m
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-300 line-clamp-3 mb-3">
                      {match.reason}
                    </p>
                    <div className="flex items-center justify-center">
                      <Button size="sm" className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600">
                        <Play className="w-3 h-3 mr-2" />
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Link>
              </Card>
            ))}
          </div>

          {matches.length === 0 && !loading && (
            <div className="text-center py-8">
              <Heart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No matches found</h3>
              <p className="text-gray-400 mb-6">
                Try adjusting your preferences and search again
              </p>
              <Button onClick={resetMatchmaker}>
                Try Different Preferences
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}