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
      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="container-mobile mx-auto py-4 sm:py-6 md:py-8">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8 md:mb-12">
          <div className="flex items-center justify-center gap-2 sm:gap-3 mb-3 sm:mb-4">
            <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-purple-400" />
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              AI Discovery
            </h1>
            <Brain className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-pink-400" />
          </div>
          <p className="text-base sm:text-lg md:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed px-4 sm:px-6 md:px-0">
            Let our AI discover your next favorite movie or show based on your mood, preferences, and the perfect moment
          </p>
        </div>

        {/* Discovery Methods */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mb-6 sm:mb-8 md:mb-12">
          <div className="flex justify-center">
            <TabsList className="inline-flex items-center p-1 sm:p-1.5 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl w-full max-w-2xl overflow-x-auto">
              <TabsTrigger 
                value="mood" 
                className="relative px-3 sm:px-4 md:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium text-white/70 rounded-xl transition-all duration-300 hover:text-white data-[state=active]:text-white data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/25 whitespace-nowrap"
              >
                Mood Based
              </TabsTrigger>
              <TabsTrigger 
                value="natural" 
                className="relative px-3 sm:px-4 md:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium text-white/70 rounded-xl transition-all duration-300 hover:text-white data-[state=active]:text-white data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/25 whitespace-nowrap"
              >
                Ask AI
              </TabsTrigger>
              <TabsTrigger 
                value="preferences" 
                className="relative px-3 sm:px-4 md:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium text-white/70 rounded-xl transition-all duration-300 hover:text-white data-[state=active]:text-white data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/25 whitespace-nowrap"
              >
                Preferences
              </TabsTrigger>
              <TabsTrigger 
                value="matchmaker" 
                className="relative px-3 sm:px-4 md:px-6 py-2 sm:py-3 text-xs sm:text-sm font-medium text-white/70 rounded-xl transition-all duration-300 hover:text-white data-[state=active]:text-white data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/25 whitespace-nowrap"
              >
                Matchmaker
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="mood" className="mt-4 sm:mt-6">
            <Card className="bg-slate-900/60 border-slate-700/50 backdrop-blur-sm shadow-xl max-w-4xl mx-auto">
              <CardHeader className="pb-6">
                <CardTitle className="text-white text-center flex items-center justify-center gap-3 text-xl sm:text-2xl font-semibold">
                  <Heart className="w-6 h-6 text-pink-400" />
                  How are you feeling right now?
                </CardTitle>
                <p className="text-slate-400 text-center text-sm mt-2">
                  Choose your current mood to get personalized recommendations
                </p>
              </CardHeader>
              <CardContent className="px-6 pb-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
                  {moods.map((mood) => {
                    const IconComponent = mood.icon
                    const isSelected = selectedMood === mood.value
                    return (
                      <button
                        key={mood.value}
                        onClick={() => handleMoodRecommendations(mood.value)}
                        disabled={loading}
                        className={`
                          relative group h-20 sm:h-24 md:h-28 lg:h-32 rounded-xl border-2 transition-all duration-300 
                          flex flex-col items-center justify-center gap-2 md:gap-3 p-3 md:p-4
                          ${isSelected 
                            ? 'bg-gradient-to-br from-purple-600 to-purple-700 border-purple-500 shadow-lg shadow-purple-500/25' 
                            : 'bg-slate-800/50 border-slate-600/50 hover:border-slate-500 hover:bg-slate-700/50'
                          }
                          ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                        `}
                      >
                        <IconComponent className={`w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 transition-colors ${isSelected ? 'text-white' : mood.color}`} />
                        <span className={`text-xs sm:text-sm md:text-base font-medium transition-colors ${
                          isSelected ? 'text-white' : 'text-slate-200'
                        }`}>
                          {mood.label}
                        </span>
                        {isSelected && (
                          <div className="absolute inset-0 rounded-xl ring-2 ring-purple-400 ring-offset-2 ring-offset-transparent"></div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="natural" className="mt-4 sm:mt-6">
            <Card className="bg-slate-900/60 border-slate-700/50 backdrop-blur-sm shadow-xl max-w-4xl mx-auto">
              <CardHeader className="pb-6">
                <CardTitle className="text-white text-center flex items-center justify-center gap-3 text-xl sm:text-2xl font-semibold">
                  <Lightbulb className="w-6 h-6 text-yellow-400" />
                  Tell our AI what you want to watch
                </CardTitle>
                <p className="text-slate-400 text-center text-sm mt-2">
                  Describe your perfect movie or show in natural language
                </p>
              </CardHeader>
              <CardContent className="space-y-6 px-6 pb-6">
                <div className="space-y-3">
                  <Textarea
                    placeholder="e.g., 'I want something funny but not too silly, maybe from the 90s' or 'Looking for a mind-bending sci-fi thriller' or 'Something cozy for a rainy evening'"
                    value={naturalLanguageQuery}
                    onChange={(e) => setNaturalLanguageQuery(e.target.value)}
                    className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-slate-400 min-h-24 text-base resize-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  />
                  <div className="text-right">
                    <span className="text-xs text-slate-500">
                      {naturalLanguageQuery.length}/500
                    </span>
                  </div>
                </div>
                <Button 
                  onClick={handleNaturalLanguageSearch} 
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 py-4 text-base font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
                  disabled={!naturalLanguageQuery.trim() || loading}
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  {loading ? 'Getting Recommendations...' : 'Get AI Recommendations'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="preferences" className="mt-4 sm:mt-6">
            <Card className="bg-slate-900/60 border-slate-700/50 backdrop-blur-sm shadow-xl max-w-4xl mx-auto">
              <CardHeader className="pb-6">
                <CardTitle className="text-white text-center flex items-center justify-center gap-3 text-xl sm:text-2xl font-semibold">
                  <Users className="w-6 h-6 text-blue-400" />
                  Your Preferences
                </CardTitle>
                <p className="text-slate-400 text-center text-sm mt-2">
                  Customize your preferences to get better recommendations
                </p>
              </CardHeader>
              <CardContent className="space-y-8 px-6 pb-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-white font-semibold mb-4 text-base flex items-center gap-2">
                      <Film className="w-4 h-4" />
                      Favorite Genres
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {genres.map((genre) => {
                        const isSelected = preferences.favoriteGenres.includes(genre)
                        return (
                          <button
                            key={genre}
                            onClick={() => {
                              const newGenres = isSelected
                                ? preferences.favoriteGenres.filter(g => g !== genre)
                                : [...preferences.favoriteGenres, genre]
                              setPreferences(prev => ({ ...prev, favoriteGenres: newGenres }))
                            }}
                            className={`
                              px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-200
                              ${isSelected
                                ? 'bg-purple-600 border-purple-500 text-white shadow-md'
                                : 'bg-slate-800/50 border-slate-600/50 text-slate-300 hover:border-slate-500 hover:bg-slate-700/50'
                              }
                            `}
                          >
                            {genre}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-white font-semibold mb-4 text-base flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Favorite Decades
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {decades.map((decade) => {
                        const isSelected = preferences.preferredDecades.includes(decade)
                        return (
                          <button
                            key={decade}
                            onClick={() => {
                              const newDecades = isSelected
                                ? preferences.preferredDecades.filter(d => d !== decade)
                                : [...preferences.preferredDecades, decade]
                              setPreferences(prev => ({ ...prev, preferredDecades: newDecades }))
                            }}
                            className={`
                              px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-200
                              ${isSelected
                                ? 'bg-purple-600 border-purple-500 text-white shadow-md'
                                : 'bg-slate-800/50 border-slate-600/50 text-slate-300 hover:border-slate-500 hover:bg-slate-700/50'
                              }
                            `}
                          >
                            {decade}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-white font-semibold text-base flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Favorite Actors
                    </label>
                    <Input
                      placeholder="e.g., Tom Hanks, Emma Stone, Denzel Washington"
                      value={preferences.favoriteActors}
                      onChange={(e) => setPreferences(prev => ({ ...prev, favoriteActors: e.target.value }))}
                      className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-slate-400 text-base py-3 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-white font-semibold text-base flex items-center gap-2">
                      <Film className="w-4 h-4" />
                      Favorite Directors
                    </label>
                    <Input
                      placeholder="e.g., Christopher Nolan, Greta Gerwig, Scorsese"
                      value={preferences.favoriteDirectors}
                      onChange={(e) => setPreferences(prev => ({ ...prev, favoriteDirectors: e.target.value }))}
                      className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-slate-400 text-base py-3 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                    />
                  </div>
                </div>

                <Button 
                  onClick={() => generateRecommendations()} 
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 py-4 text-base font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
                  disabled={loading}
                >
                  <Brain className="w-5 h-5 mr-2" />
                  {loading ? 'Generating Recommendations...' : 'Generate Personalized Recommendations'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="matchmaker" className="mt-6">
            <MovieMatchmaker />
          </TabsContent>
        </Tabs>

        <Separator className="my-8 sm:my-12 bg-slate-700/50" />

        {/* Recommendations Results */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
              <Sparkles className="w-7 h-7 sm:w-8 sm:h-8 text-purple-400" />
              AI Recommendations
            </h2>
            <Button 
              onClick={loadQuickRecommendations} 
              variant="outline" 
              className="border-slate-600 bg-slate-800/50 text-white hover:bg-slate-700 px-4 py-2 text-sm font-medium"
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
              <span className="sm:hidden">↻</span>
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
            <div className="text-center py-8 sm:py-12 px-4">
              <Brain className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No recommendations yet</h3>
              <p className="text-sm sm:text-base text-gray-400 mb-6 max-w-md mx-auto">
                Choose your mood or tell us what you want to watch to get AI-powered recommendations!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}