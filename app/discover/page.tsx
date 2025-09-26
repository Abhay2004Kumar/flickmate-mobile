'use client'

import { useState, useEffect } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { 
  Sparkles, 
  Star, 
  Film, 
  Brain, 
  Heart,
  Zap,
  RefreshCw,
  Lightbulb,
  TrendingUp,
  Users,
  Clock,
  Smile,
  Frown,
  Meh
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import MovieMatchmaker from '@/components/movie-matchmaker'

interface AIRecommendation {
  title: string
  year?: number
  genre: string
  reason: string
  confidence: number
  mood: string
  tmdbData?: {
    id: number
    title: string
    overview: string
    poster_path?: string
    backdrop_path?: string
    vote_average: number
    release_date: string
    media_type: 'movie' | 'tv'
    genre_ids: number[]
  }
}

const moods = [
  { value: 'happy', label: 'Happy', icon: Smile, color: 'text-yellow-400' },
  { value: 'sad', label: 'Sad', icon: Frown, color: 'text-blue-400' },
  { value: 'excited', label: 'Excited', icon: Zap, color: 'text-orange-400' },
  { value: 'relaxed', label: 'Relaxed', icon: Meh, color: 'text-green-400' },
  { value: 'adventurous', label: 'Adventurous', icon: TrendingUp, color: 'text-red-400' },
  { value: 'romantic', label: 'Romantic', icon: Heart, color: 'text-pink-400' },
  { value: 'thrilled', label: 'Thrilled', icon: Lightbulb, color: 'text-purple-400' },
  { value: 'nostalgic', label: 'Nostalgic', icon: Clock, color: 'text-amber-400' },
  { value: 'curious', label: 'Curious', icon: Brain, color: 'text-cyan-400' }
]

const genres = [
  'Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 
  'Drama', 'Family', 'Fantasy', 'History', 'Horror', 'Music', 'Mystery', 
  'Romance', 'Science Fiction', 'Thriller', 'War', 'Western'
]

const decades = ['2020s', '2010s', '2000s', '1990s', '1980s', '1970s', '1960s', 'Classic (Pre-1960s)']

export default function DiscoveryPage() {
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedMood, setSelectedMood] = useState('')
  const [naturalLanguageQuery, setNaturalLanguageQuery] = useState('')
  const [preferences, setPreferences] = useState({
    favoriteGenres: [] as string[],
    favoriteActors: '',
    favoriteDirectors: '',
    preferredDecades: [] as string[]
  })
  const [activeTab, setActiveTab] = useState('mood')

  useEffect(() => {
    // Load quick recommendations on page load
    loadQuickRecommendations()
  }, [])

  const loadQuickRecommendations = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/recommendations?mood=relaxed')
      const data = await response.json()
      
      if (data.success) {
        setRecommendations(data.data.recommendations)
      }
    } catch (error) {
      console.error('Failed to load recommendations:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateRecommendations = async (customRequest?: Partial<{
    currentMood: string
    userPreferences: {
      favoriteGenres?: string[]
      favoriteActors?: string[]
      favoriteDirectors?: string[]
      preferredDecades?: string[]
    }
    specificRequest?: string
    contextualInfo?: Record<string, unknown>
  }>) => {
    setLoading(true)
    try {
      const requestBody = customRequest || {
        currentMood: selectedMood,
        userPreferences: {
          favoriteGenres: preferences.favoriteGenres,
          favoriteActors: preferences.favoriteActors ? preferences.favoriteActors.split(',').map(s => s.trim()) : undefined,
          favoriteDirectors: preferences.favoriteDirectors ? preferences.favoriteDirectors.split(',').map(s => s.trim()) : undefined,
          preferredDecades: preferences.preferredDecades
        },
        specificRequest: naturalLanguageQuery || undefined,
        contextualInfo: {
          timeOfDay: getTimeOfDay(),
          dayOfWeek: isWeekend() ? 'weekend' : 'weekday',
          season: getCurrentSeason(),
          watchingAlone: true
        }
      }

      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      })

      const data = await response.json()
      
      if (data.success) {
        setRecommendations(data.data.recommendations)
      }
    } catch (error) {
      console.error('Failed to generate recommendations:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMoodRecommendations = async (mood: string) => {
    setSelectedMood(mood)
    await generateRecommendations({ 
      currentMood: mood,
      contextualInfo: {
        timeOfDay: getTimeOfDay(),
        dayOfWeek: isWeekend() ? 'weekend' : 'weekday'
      }
    })
  }

  const handleNaturalLanguageSearch = async () => {
    if (!naturalLanguageQuery.trim()) return
    
    await generateRecommendations({
      specificRequest: naturalLanguageQuery,
      contextualInfo: {
        timeOfDay: getTimeOfDay(),
        dayOfWeek: isWeekend() ? 'weekend' : 'weekday'
      }
    })
  }

  const getImageUrl = (path: string) => {
    return path ? `https://image.tmdb.org/t/p/w500${path}` : null
  }

  const getTimeOfDay = () => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 12) return 'morning'
    if (hour >= 12 && hour < 17) return 'afternoon'
    if (hour >= 17 && hour < 22) return 'evening'
    return 'late-night'
  }

  const isWeekend = () => {
    const day = new Date().getDay()
    return day === 0 || day === 6
  }

  const getCurrentSeason = () => {
    const month = new Date().getMonth()
    if (month >= 2 && month <= 4) return 'spring'
    if (month >= 5 && month <= 7) return 'summer'
    if (month >= 8 && month <= 10) return 'fall'
    return 'winter'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sparkles className="w-8 h-8 text-purple-400" />
            <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              AI Discovery
            </h1>
            <Brain className="w-8 h-8 text-pink-400" />
          </div>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Let our AI discover your next favorite movie or show based on your mood, preferences, and the perfect moment
          </p>
        </div>

        {/* Discovery Methods */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mb-8">
          <TabsList className="grid w-full grid-cols-4 bg-black/40 max-w-3xl mx-auto">
            <TabsTrigger value="mood">Mood Based</TabsTrigger>
            <TabsTrigger value="natural">Ask AI</TabsTrigger>
            <TabsTrigger value="preferences">My Preferences</TabsTrigger>
            <TabsTrigger value="matchmaker">Matchmaker</TabsTrigger>
          </TabsList>

          <TabsContent value="mood" className="mt-6">
            <Card className="bg-black/20 border-white/20 backdrop-blur-sm max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="text-white text-center flex items-center justify-center gap-2">
                  <Heart className="w-5 h-5" />
                  How are you feeling right now?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-4">
                  {moods.map((mood) => {
                    const IconComponent = mood.icon
                    return (
                      <Button
                        key={mood.value}
                        variant={selectedMood === mood.value ? "default" : "outline"}
                        className={`h-20 flex flex-col gap-2 border-white/20 ${
                          selectedMood === mood.value 
                            ? 'bg-purple-600 hover:bg-purple-700' 
                            : 'hover:bg-white/10'
                        }`}
                        onClick={() => handleMoodRecommendations(mood.value)}
                      >
                        <IconComponent className={`w-6 h-6 ${mood.color}`} />
                        <span className="text-xs">{mood.label}</span>
                      </Button>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="natural" className="mt-6">
            <Card className="bg-black/20 border-white/20 backdrop-blur-sm max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="text-white text-center flex items-center justify-center gap-2">
                  <Lightbulb className="w-5 h-5" />
                  Tell our AI what you want to watch
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Textarea
                    placeholder="e.g., 'I want something funny but not too silly, maybe from the 90s' or 'Looking for a mind-bending sci-fi thriller' or 'Something cozy for a rainy evening'"
                    value={naturalLanguageQuery}
                    onChange={(e) => setNaturalLanguageQuery(e.target.value)}
                    className="bg-black/20 border-white/20 text-white placeholder:text-gray-400 min-h-20"
                  />
                </div>
                <Button 
                  onClick={handleNaturalLanguageSearch} 
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  disabled={!naturalLanguageQuery.trim() || loading}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Get AI Recommendations
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="preferences" className="mt-6">
            <Card className="bg-black/20 border-white/20 backdrop-blur-sm max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="text-white text-center flex items-center justify-center gap-2">
                  <Users className="w-5 h-5" />
                  Your Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="text-white font-medium mb-2 block">Favorite Genres</label>
                  <div className="flex flex-wrap gap-2">
                    {genres.map((genre) => (
                      <Badge
                        key={genre}
                        variant={preferences.favoriteGenres.includes(genre) ? "default" : "outline"}
                        className={`cursor-pointer ${
                          preferences.favoriteGenres.includes(genre)
                            ? 'bg-purple-600 hover:bg-purple-700'
                            : 'border-white/20 hover:bg-white/10'
                        }`}
                        onClick={() => {
                          const newGenres = preferences.favoriteGenres.includes(genre)
                            ? preferences.favoriteGenres.filter(g => g !== genre)
                            : [...preferences.favoriteGenres, genre]
                          setPreferences(prev => ({ ...prev, favoriteGenres: newGenres }))
                        }}
                      >
                        {genre}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-white font-medium mb-2 block">Favorite Decades</label>
                  <div className="flex flex-wrap gap-2">
                    {decades.map((decade) => (
                      <Badge
                        key={decade}
                        variant={preferences.preferredDecades.includes(decade) ? "default" : "outline"}
                        className={`cursor-pointer ${
                          preferences.preferredDecades.includes(decade)
                            ? 'bg-purple-600 hover:bg-purple-700'
                            : 'border-white/20 hover:bg-white/10'
                        }`}
                        onClick={() => {
                          const newDecades = preferences.preferredDecades.includes(decade)
                            ? preferences.preferredDecades.filter(d => d !== decade)
                            : [...preferences.preferredDecades, decade]
                          setPreferences(prev => ({ ...prev, preferredDecades: newDecades }))
                        }}
                      >
                        {decade}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-white font-medium mb-2 block">Favorite Actors</label>
                    <Input
                      placeholder="e.g., Tom Hanks, Emma Stone, Denzel Washington"
                      value={preferences.favoriteActors}
                      onChange={(e) => setPreferences(prev => ({ ...prev, favoriteActors: e.target.value }))}
                      className="bg-black/20 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>
                  <div>
                    <label className="text-white font-medium mb-2 block">Favorite Directors</label>
                    <Input
                      placeholder="e.g., Christopher Nolan, Greta Gerwig, Scorsese"
                      value={preferences.favoriteDirectors}
                      onChange={(e) => setPreferences(prev => ({ ...prev, favoriteDirectors: e.target.value }))}
                      className="bg-black/20 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <Button 
                  onClick={() => generateRecommendations()} 
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  disabled={loading}
                >
                  <Brain className="w-4 h-4 mr-2" />
                  Generate Personalized Recommendations
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="matchmaker" className="mt-6">
            <MovieMatchmaker />
          </TabsContent>
        </Tabs>

        <Separator className="my-8 bg-white/20" />

        {/* Recommendations Results */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-purple-400" />
              AI Recommendations
            </h2>
            <Button 
              onClick={loadQuickRecommendations} 
              variant="outline" 
              className="border-white/20 text-white hover:bg-white/10"
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 p-0 m-0">
              {Array.from({ length: 8 }).map((_, index) => (
                <Card key={index} className="bg-black/20 border-white/10 animate-pulse p-0 m-0">
                  <div className="aspect-[2/3] bg-white/10 p-0 m-0"></div>
                  <CardContent className="p-4">
                    <div className="h-4 bg-white/10 rounded mb-2"></div>
                    <div className="h-3 bg-white/10 rounded mb-2 w-3/4"></div>
                    <div className="h-16 bg-white/10 rounded"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 p-0 m-0">
              {recommendations.map((rec, index) => (
                <Card key={index} className="bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group p-0 m-0">
                  <Link 
                    href={rec.tmdbData ? 
                      (rec.tmdbData.media_type === 'tv' ? `/tv/${rec.tmdbData.id}` : `/movies/${rec.tmdbData.id}`) :
                      '#'
                    }
                    className="block p-0 m-0"
                  >
                    <div className="aspect-[2/3] relative overflow-hidden p-0 m-0">
                      {rec.tmdbData?.poster_path ? (
                        <Image
                          src={getImageUrl(rec.tmdbData.poster_path) || ''}
                          alt={rec.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center p-0 m-0">
                          <Film className="w-16 h-16 text-white/50" />
                        </div>
                      )}
                      <div className="absolute top-3 right-3 p-0 m-0">
                        <Badge className="bg-black/70 text-white">
                          {rec.confidence}% match
                        </Badge>
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-white mb-1 truncate">
                        {rec.title} {rec.year && `(${rec.year})`}
                      </h3>
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
                          {rec.genre}
                        </Badge>
                        {rec.tmdbData?.vote_average && (
                          <div className="flex items-center text-yellow-400">
                            <Star className="w-4 h-4 fill-current mr-1" />
                            <span className="text-sm">{rec.tmdbData.vote_average.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-300 line-clamp-3">
                        {rec.reason}
                      </p>
                    </CardContent>
                  </Link>
                </Card>
              ))}
            </div>
          )}

          {!loading && recommendations.length === 0 && (
            <div className="text-center py-12">
              <Brain className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No recommendations yet</h3>
              <p className="text-gray-400 mb-6">
                Choose your mood or tell us what you want to watch to get AI-powered recommendations!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}