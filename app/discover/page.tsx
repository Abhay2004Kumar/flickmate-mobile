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
import { StaggerGroup, StaggerItem } from '@/components/ui/fade-in'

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
    <div className="min-h-screen bg-flickmate">
      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        
        /* Enhanced responsive utilities for discover page */
        @media (min-width: 475px) {
          .xs\\:text-2xl { font-size: 1.5rem; line-height: 2rem; }
          .xs\\:text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
          .xs\\:w-6 { width: 1.5rem; }
          .xs\\:h-6 { height: 1.5rem; }
          .xs\\:w-7 { width: 1.75rem; }
          .xs\\:h-7 { height: 1.75rem; }
          .xs\\:px-4 { padding-left: 1rem; padding-right: 1rem; }
          .xs\\:py-4 { padding-top: 1rem; padding-bottom: 1rem; }
          .xs\\:px-5 { padding-left: 1.25rem; padding-right: 1.25rem; }
          .xs\\:py-5 { padding-top: 1.25rem; padding-bottom: 1.25rem; }
          .xs\\:gap-4 { gap: 1rem; }
          .xs\\:gap-5 { gap: 1.25rem; }
          .xs\\:mb-2 { margin-bottom: 0.5rem; }
          .xs\\:mb-3 { margin-bottom: 0.75rem; }
          .xs\\:mb-4 { margin-bottom: 1rem; }
          .xs\\:mb-5 { margin-bottom: 1.25rem; }
          .xs\\:mt-3 { margin-top: 0.75rem; }
          .xs\\:mt-4 { margin-top: 1rem; }
          .xs\\:mt-5 { margin-top: 1.25rem; }
          .xs\\:pb-5 { padding-bottom: 1.25rem; }
          .xs\\:pt-5 { padding-top: 1.25rem; }
          .xs\\:space-y-3 > :not([hidden]) ~ :not([hidden]) {
            --tw-space-y-reverse: 0;
            margin-top: calc(0.75rem * calc(1 - var(--tw-space-y-reverse)));
            margin-bottom: calc(0.75rem * var(--tw-space-y-reverse));
          }
          .xs\\:space-y-5 > :not([hidden]) ~ :not([hidden]) {
            --tw-space-y-reverse: 0;
            margin-top: calc(1.25rem * calc(1 - var(--tw-space-y-reverse)));
            margin-bottom: calc(1.25rem * var(--tw-space-y-reverse));
          }
          .xs\\:space-y-7 > :not([hidden]) ~ :not([hidden]) {
            --tw-space-y-reverse: 0;
            margin-top: calc(1.75rem * calc(1 - var(--tw-space-y-reverse)));
            margin-bottom: calc(1.75rem * var(--tw-space-y-reverse));
          }
          .xs\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .xs\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .xs\\:max-w-sm { max-width: 24rem; }
          .xs\\:max-w-md { max-width: 28rem; }
          .xs\\:max-w-lg { max-width: 32rem; }
          .xs\\:rounded-xl { border-radius: 0.75rem; }
          .xs\\:h-18 { height: 4.5rem; }
          .xs\\:h-14 { height: 3.5rem; }
          .xs\\:line-clamp-4 {
            display: -webkit-box;
            -webkit-line-clamp: 4;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
        }
        
        /* Improved mobile-first responsive design */
        @media (max-width: 640px) {
          .mobile-optimized-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.75rem;
          }
          
          .mobile-card-spacing {
            padding: 0.75rem;
          }
          
          .mobile-text-responsive {
            font-size: 0.875rem;
            line-height: 1.25rem;
          }
          
          .mobile-button-size {
            min-height: 44px;
            font-size: 0.875rem;
            padding: 0.75rem 1rem;
          }
          
          .mobile-touch-target {
            min-height: 44px;
            min-width: 44px;
            cursor: pointer;
            transition: transform 0.2s ease, box-shadow 0.2s ease;
          }
          
          .mobile-touch-target:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(229, 9, 20, 0.15);
          }
          
          .mobile-touch-target:active {
            transform: translateY(0);
            box-shadow: 0 2px 8px rgba(229, 9, 20, 0.1);
          }
        }
        
        /* Enhanced tablet breakpoint */
        @media (min-width: 768px) and (max-width: 1024px) {
          .tablet-grid-3 {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          
          .tablet-grid-4 {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
        
        /* Touch-friendly interactions */
        @media (max-width: 640px) {
          .touch-card {
            -webkit-tap-highlight-color: rgba(147, 51, 234, 0.1);
            touch-action: manipulation;
          }
          
          .touch-card:active {
            transform: scale(0.98);
            transition: transform 0.1s ease;
          }
        }
        
        /* Smooth hover effects for larger screens */
        @media (min-width: 768px) {
          .hover-scale:hover {
            transform: scale(1.05);
            transition: transform 0.3s ease;
          }
          
          .hover-glow:hover {
            box-shadow: 0 0 20px rgba(147, 51, 234, 0.3);
          }
        }
      `}</style>
      <div className="container mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 md:py-8 lg:py-10 xl:py-12">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8 md:mb-10 lg:mb-12 xl:mb-16">
          <div className="flex items-center justify-center gap-2 sm:gap-3 md:gap-4 mb-3 sm:mb-4 md:mb-5 lg:mb-6">
            <Sparkles className="w-5 h-5 xs:w-6 xs:h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-9 lg:h-9 xl:w-10 xl:h-10 text-flickmate-red flex-shrink-0" />
            <h1 className="text-xl xs:text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-bold text-flickmate leading-tight">
              AI Discovery
            </h1>
            <Brain className="w-5 h-5 xs:w-6 xs:h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-9 lg:h-9 xl:w-10 xl:h-10 text-flickmate-red flex-shrink-0" />
          </div>
          <p className="text-sm xs:text-base sm:text-lg md:text-xl lg:text-2xl text-flickmate-secondary max-w-xs xs:max-w-sm sm:max-w-md md:max-w-2xl lg:max-w-3xl xl:max-w-4xl mx-auto leading-relaxed px-2 xs:px-4 sm:px-6 md:px-8 lg:px-0">
            Let our AI discover your next favorite movie or show based on your mood, preferences, and the perfect moment
          </p>
        </div>

        {/* Discovery Methods */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mb-6 sm:mb-8 md:mb-10 lg:mb-12 xl:mb-16">
          <div className="flex justify-center px-2 sm:px-4">
            <TabsList className="inline-flex items-center p-1 xs:p-1.5 sm:p-2 bg-flickmate-secondary rounded-lg sm:rounded-xl border border-flickmate w-full max-w-xs xs:max-w-sm sm:max-w-md md:max-w-lg lg:max-w-2xl xl:max-w-3xl overflow-x-auto scrollbar-hide flat">
              <TabsTrigger 
                value="mood" 
                className="relative px-2 xs:px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 xs:py-2 sm:py-2.5 md:py-3 text-xs xs:text-sm sm:text-base font-medium text-flickmate-muted rounded-lg sm:rounded-lg transition-all duration-300 hover:text-flickmate data-[state=active]:text-white data-[state=active]:bg-flickmate-red whitespace-nowrap flex-shrink-0 min-w-0 flat"
              >
                <span className="hidden xs:inline">Mood Based</span>
                <span className="xs:hidden">Mood</span>
              </TabsTrigger>
              <TabsTrigger 
                value="natural" 
                className="relative px-2 xs:px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 xs:py-2 sm:py-2.5 md:py-3 text-xs xs:text-sm sm:text-base font-medium text-flickmate-muted rounded-lg sm:rounded-lg transition-all duration-300 hover:text-flickmate data-[state=active]:text-white data-[state=active]:bg-flickmate-red whitespace-nowrap flex-shrink-0 min-w-0 flat"
              >
                <span className="hidden xs:inline">Ask AI</span>
                <span className="xs:hidden">AI</span>
              </TabsTrigger>
              <TabsTrigger 
                value="preferences" 
                className="relative px-2 xs:px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 xs:py-2 sm:py-2.5 md:py-3 text-xs xs:text-sm sm:text-base font-medium text-flickmate-muted rounded-lg sm:rounded-lg transition-all duration-300 hover:text-flickmate data-[state=active]:text-white data-[state=active]:bg-flickmate-red whitespace-nowrap flex-shrink-0 min-w-0 flat"
              >
                <span className="hidden sm:inline">Preferences</span>
                <span className="sm:hidden">Prefs</span>
              </TabsTrigger>
              <TabsTrigger 
                value="matchmaker" 
                className="relative px-2 xs:px-3 sm:px-4 md:px-5 lg:px-6 py-1.5 xs:py-2 sm:py-2.5 md:py-3 text-xs xs:text-sm sm:text-base font-medium text-flickmate-muted rounded-lg sm:rounded-lg transition-all duration-300 hover:text-flickmate data-[state=active]:text-white data-[state=active]:bg-flickmate-red whitespace-nowrap flex-shrink-0 min-w-0 flat"
              >
                <span className="hidden sm:inline">Matchmaker</span>
                <span className="sm:hidden">Match</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="mood" className="mt-4 xs:mt-5 sm:mt-6 md:mt-8 px-2 sm:px-4">
            <Card className="card-flickmate max-w-xs xs:max-w-sm sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl mx-auto">
              <CardHeader className="pb-4 xs:pb-5 sm:pb-6 md:pb-8 px-3 xs:px-4 sm:px-6 pt-4 xs:pt-5 sm:pt-6">
                <CardTitle className="text-flickmate text-center flex items-center justify-center gap-2 xs:gap-3 md:gap-4 text-base xs:text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold">
                  <Heart className="w-4 h-4 xs:w-5 xs:h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-flickmate-red flex-shrink-0" />
                  <span className="leading-tight">How are you feeling right now?</span>
                </CardTitle>
                <p className="text-flickmate-muted text-center text-xs xs:text-sm sm:text-base mt-2 xs:mt-3 md:mt-4 px-2 xs:px-4 sm:px-0">
                  Choose your current mood to get personalized recommendations
                </p>
              </CardHeader>
              <CardContent className="px-3 xs:px-4 sm:px-6 pb-4 xs:pb-5 sm:pb-6 md:pb-8">
                <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 xs:gap-4 sm:gap-4 md:gap-5 lg:gap-6">
                  {moods.map((mood) => {
                    const IconComponent = mood.icon
                    const isSelected = selectedMood === mood.value
                    return (
                      <button
                        key={mood.value}
                        onClick={() => handleMoodRecommendations(mood.value)}
                        disabled={loading}
                        className={`
                          relative group h-24 xs:h-26 sm:h-28 md:h-30 lg:h-32 xl:h-36 rounded-lg border-2 transition-all duration-300 
                          flex flex-col items-center justify-center gap-2 xs:gap-2 md:gap-3 p-2 xs:p-3 md:p-4 flat min-h-[96px]
                          ${isSelected 
                            ? 'bg-flickmate-red border-flickmate-red' 
                            : 'bg-flickmate-secondary border-flickmate hover:border-flickmate-text-muted hover:bg-flickmate-tertiary'
                          }
                          ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-105'}
                        `}
                      >
                        <IconComponent className={`w-5 h-5 xs:w-6 xs:h-6 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 transition-all duration-300 ${isSelected ? 'text-white' : 'text-flickmate-red'} group-hover:scale-110 flex-shrink-0`} />
                        <span className={`text-xs xs:text-sm sm:text-sm md:text-base font-medium transition-colors text-center leading-snug px-1 break-words hyphens-auto max-w-full ${
                          isSelected ? 'text-white' : 'text-flickmate-secondary'
                        }`}>
                          {mood.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="natural" className="mt-4 xs:mt-5 sm:mt-6 md:mt-8 px-2 sm:px-4">
            <Card className="card-flickmate max-w-xs xs:max-w-sm sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl mx-auto">
              <CardHeader className="pb-4 xs:pb-5 sm:pb-6 md:pb-8 px-3 xs:px-4 sm:px-6 pt-4 xs:pt-5 sm:pt-6">
                <CardTitle className="text-flickmate text-center flex items-center justify-center gap-2 xs:gap-3 md:gap-4 text-base xs:text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold">
                  <Lightbulb className="w-4 h-4 xs:w-5 xs:h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-flickmate-red flex-shrink-0" />
                  <span className="leading-tight">Tell our AI what you want to watch</span>
                </CardTitle>
                <p className="text-flickmate-muted text-center text-xs xs:text-sm sm:text-base mt-2 xs:mt-3 md:mt-4 px-2 xs:px-4 sm:px-0">
                  Describe your perfect movie or show in natural language
                </p>
              </CardHeader>
              <CardContent className="space-y-4 xs:space-y-5 sm:space-y-6 px-3 xs:px-4 sm:px-6 pb-4 xs:pb-5 sm:pb-6 md:pb-8">
                <div className="space-y-2 xs:space-y-3">
                  <Textarea
                    placeholder="e.g., 'I want something funny but not too silly, maybe from the 90s' or 'Looking for a mind-bending sci-fi thriller' or 'Something cozy for a rainy evening'"
                    value={naturalLanguageQuery}
                    onChange={(e) => setNaturalLanguageQuery(e.target.value)}
                    className="bg-flickmate-tertiary border-flickmate text-flickmate placeholder:text-flickmate-muted min-h-20 xs:min-h-24 sm:min-h-28 md:min-h-32 text-sm xs:text-base resize-none focus:border-flickmate-red transition-all rounded-lg flat"
                  />
                  <div className="text-right">
                    <span className="text-xs text-flickmate-muted">
                      {naturalLanguageQuery.length}/500
                    </span>
                  </div>
                </div>
                <Button 
                  onClick={handleNaturalLanguageSearch} 
                  className="w-full btn-flickmate-primary py-3 xs:py-4 sm:py-4 md:py-5 text-sm xs:text-base sm:text-lg font-semibold transition-colors disabled:opacity-50"
                  disabled={!naturalLanguageQuery.trim() || loading}
                >
                  <Sparkles className="w-4 h-4 xs:w-5 xs:h-5 mr-2" />
                  <span className="hidden xs:inline">{loading ? 'Getting Recommendations...' : 'Get AI Recommendations'}</span>
                  <span className="xs:hidden">{loading ? 'Getting...' : 'Get AI Recs'}</span>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="preferences" className="mt-4 xs:mt-5 sm:mt-6 md:mt-8 px-2 sm:px-4">
            <Card className="card-flickmate max-w-xs xs:max-w-sm sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl mx-auto">
              <CardHeader className="pb-4 xs:pb-5 sm:pb-6 md:pb-8 px-3 xs:px-4 sm:px-6 pt-4 xs:pt-5 sm:pt-6">
                <CardTitle className="text-flickmate text-center flex items-center justify-center gap-2 xs:gap-3 md:gap-4 text-base xs:text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold">
                  <Users className="w-4 h-4 xs:w-5 xs:h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-flickmate-red flex-shrink-0" />
                  <span className="leading-tight">Your Preferences</span>
                </CardTitle>
                <p className="text-flickmate-muted text-center text-xs xs:text-sm sm:text-base mt-2 xs:mt-3 md:mt-4 px-2 xs:px-4 sm:px-0">
                  Customize your preferences to get better recommendations
                </p>
              </CardHeader>
              <CardContent className="space-y-6 xs:space-y-7 sm:space-y-8 px-3 xs:px-4 sm:px-6 pb-4 xs:pb-5 sm:pb-6 md:pb-8">
                <div className="space-y-4 xs:space-y-5 sm:space-y-6">
                  <div>
                    <label className="text-flickmate font-semibold mb-3 xs:mb-4 text-sm xs:text-base flex items-center gap-2">
                      <Film className="w-3 h-3 xs:w-4 xs:h-4" />
                      Favorite Genres
                    </label>
                    <div className="flex flex-wrap gap-1.5 xs:gap-2 sm:gap-3">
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
                              px-2 xs:px-3 py-1.5 xs:py-2 rounded-md xs:rounded-lg text-xs xs:text-sm font-medium border transition-all duration-200 hover:scale-105 flat
                              ${isSelected
                                ? 'bg-flickmate-red border-flickmate-red text-white'
                                : 'bg-flickmate-secondary border-flickmate text-flickmate-secondary hover:border-flickmate-text-muted hover:bg-flickmate-tertiary'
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
                    <label className="text-flickmate font-semibold mb-3 xs:mb-4 text-sm xs:text-base flex items-center gap-2">
                      <Clock className="w-3 h-3 xs:w-4 xs:h-4" />
                      Favorite Decades
                    </label>
                    <div className="flex flex-wrap gap-1.5 xs:gap-2 sm:gap-3">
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
                              px-2 xs:px-3 py-1.5 xs:py-2 rounded-md xs:rounded-lg text-xs xs:text-sm font-medium border transition-all duration-200 hover:scale-105 flat
                              ${isSelected
                                ? 'bg-flickmate-red border-flickmate-red text-white'
                                : 'bg-flickmate-secondary border-flickmate text-flickmate-secondary hover:border-flickmate-text-muted hover:bg-flickmate-tertiary'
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xs:gap-5 sm:gap-6">
                  <div className="space-y-2 xs:space-y-3">
                    <label className="text-flickmate font-semibold text-sm xs:text-base flex items-center gap-2">
                      <Users className="w-3 h-3 xs:w-4 xs:h-4" />
                      Favorite Actors
                    </label>
                    <Input
                      placeholder="e.g., Tom Hanks, Emma Stone"
                      value={preferences.favoriteActors}
                      onChange={(e) => setPreferences(prev => ({ ...prev, favoriteActors: e.target.value }))}
                      className="bg-flickmate-tertiary border-flickmate text-flickmate placeholder:text-flickmate-muted text-sm xs:text-base py-2.5 xs:py-3 focus:border-flickmate-red transition-all rounded-lg flat"
                    />
                  </div>
                  <div className="space-y-2 xs:space-y-3">
                    <label className="text-flickmate font-semibold text-sm xs:text-base flex items-center gap-2">
                      <Film className="w-3 h-3 xs:w-4 xs:h-4" />
                      Favorite Directors
                    </label>
                    <Input
                      placeholder="e.g., Christopher Nolan, Greta Gerwig"
                      value={preferences.favoriteDirectors}
                      onChange={(e) => setPreferences(prev => ({ ...prev, favoriteDirectors: e.target.value }))}
                      className="bg-flickmate-tertiary border-flickmate text-flickmate placeholder:text-flickmate-muted text-sm xs:text-base py-2.5 xs:py-3 focus:border-flickmate-red transition-all rounded-lg flat"
                    />
                  </div>
                </div>

                <Button 
                  onClick={() => generateRecommendations()} 
                  className="w-full btn-flickmate-primary py-3 xs:py-4 sm:py-4 md:py-5 text-sm xs:text-base sm:text-lg font-semibold transition-colors disabled:opacity-50"
                  disabled={loading}
                >
                  <Brain className="w-4 h-4 xs:w-5 xs:h-5 mr-2" />
                  <span className="hidden sm:inline">{loading ? 'Generating Recommendations...' : 'Generate Personalized Recommendations'}</span>
                  <span className="sm:hidden">{loading ? 'Generating...' : 'Generate Recommendations'}</span>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="matchmaker" className="mt-4 xs:mt-5 sm:mt-6 md:mt-8 px-2 sm:px-4">
            <div className="max-w-xs xs:max-w-sm sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl mx-auto">
              <MovieMatchmaker />
            </div>
          </TabsContent>
        </Tabs>

        <Separator className="my-6 xs:my-8 sm:my-10 md:my-12 lg:my-16 bg-flickmate" />

        {/* Recommendations Results */}
        <div className="mb-6 sm:mb-8 md:mb-10 lg:mb-12 px-2 sm:px-4">
          <div className="flex flex-col xs:flex-row items-start xs:items-center justify-between gap-3 xs:gap-4 mb-4 xs:mb-5 sm:mb-6 md:mb-8">
            <h2 className="text-lg xs:text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-flickmate flex items-center gap-2 xs:gap-3 md:gap-4">
              <Sparkles className="w-5 h-5 xs:w-6 xs:h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-flickmate-red flex-shrink-0" />
              <span className="leading-tight">AI Recommendations</span>
            </h2>
            <Button 
              onClick={loadQuickRecommendations} 
              variant="outline" 
              className="btn-flickmate-secondary px-3 xs:px-4 py-2 xs:py-2.5 text-xs xs:text-sm font-medium transition-all flex-shrink-0"
              disabled={loading}
            >
              <RefreshCw className={`w-3 h-3 xs:w-4 xs:h-4 sm:mr-2 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2 xs:gap-3 sm:gap-4 md:gap-5 lg:gap-6 mobile-optimized-grid">
              {Array.from({ length: 12 }).map((_, index) => (
                <Card key={index} className="card-flickmate animate-pulse rounded-lg overflow-hidden mobile-touch-target">
                  <div className="aspect-[2/3] bg-flickmate-tertiary rounded-t-lg"></div>
                  <CardContent className="p-3 xs:p-4">
                    <div className="h-4 bg-flickmate-tertiary rounded mb-2"></div>
                    <div className="h-6 bg-flickmate-tertiary rounded mb-3 w-3/4"></div>
                    <div className="h-12 bg-flickmate-tertiary rounded"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <StaggerGroup className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 xs:gap-4 sm:gap-5 md:gap-6">
              {recommendations.map((rec, index) => (
                <StaggerItem key={index}>
                <Card className="card-flickmate hover:bg-flickmate-tertiary hover:border-flickmate-text-muted transition-all duration-300 overflow-hidden group rounded-lg hover:scale-105">
                  <Link
                    href={rec.tmdbData ? 
                      (rec.tmdbData.media_type === 'tv' ? `/tv/${rec.tmdbData.id}` : `/movies/${rec.tmdbData.id}`) :
                      '#'
                    }
                    className="block"
                  >
                    <div className="aspect-[2/3] relative overflow-hidden">
                      {rec.tmdbData?.poster_path ? (
                        <Image
                          src={getImageUrl(rec.tmdbData.poster_path) || ''}
                          alt={rec.title}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-300"
                          sizes="(max-width: 480px) 50vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, (max-width: 1536px) 20vw, 16vw"
                        />
                      ) : (
                        <div className="w-full h-full bg-flickmate-tertiary flex items-center justify-center">
                          <Film className="w-12 h-12 xs:w-14 xs:h-14 sm:w-16 sm:h-16 text-flickmate-muted" />
                        </div>
                      )}
                      <div className="absolute top-2 xs:top-3 right-2 xs:right-3">
                        <Badge className="bg-flickmate/80 text-white text-xs xs:text-sm px-1.5 xs:px-2 py-0.5 xs:py-1 flat">
                          {rec.confidence}%
                        </Badge>
                      </div>
                    </div>
                    <CardContent className="p-3 xs:p-4">
                      <h3 className="font-semibold text-flickmate mb-2 text-sm xs:text-base line-clamp-2 leading-tight">
                        {rec.title} {rec.year && `(${rec.year})`}
                      </h3>
                      <div className="flex items-center justify-between mb-3 gap-2">
                        <Badge variant="secondary" className="bg-flickmate-tertiary text-flickmate-secondary text-xs px-2 py-1 truncate flex-1 flat">
                          {rec.genre}
                        </Badge>
                        {rec.tmdbData?.vote_average && (
                          <div className="flex items-center text-flickmate-gold flex-shrink-0">
                            <Star className="w-3 h-3 xs:w-4 xs:h-4 fill-current mr-1" />
                            <span className="text-xs xs:text-sm">{rec.tmdbData.vote_average.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs xs:text-sm text-flickmate-secondary line-clamp-3 xs:line-clamp-4 leading-relaxed">
                        {rec.reason}
                      </p>
                    </CardContent>
                  </Link>
                </Card>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}

          {!loading && recommendations.length === 0 && (
            <div className="text-center py-6 xs:py-8 sm:py-10 md:py-12 lg:py-16 px-3 xs:px-4 sm:px-6">
              <Brain className="w-10 h-10 xs:w-12 xs:h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 text-flickmate-muted mx-auto mb-3 xs:mb-4 sm:mb-6" />
              <h3 className="text-base xs:text-lg sm:text-xl md:text-2xl font-semibold text-flickmate mb-2 xs:mb-3 sm:mb-4">No recommendations yet</h3>
              <p className="text-xs xs:text-sm sm:text-base md:text-lg text-flickmate-muted mb-4 xs:mb-5 sm:mb-6 max-w-xs xs:max-w-sm sm:max-w-md md:max-w-lg mx-auto leading-relaxed">
                Choose your mood or tell us what you want to watch to get AI-powered recommendations!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}