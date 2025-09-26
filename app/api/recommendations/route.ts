import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { geminiService, RecommendationRequest } from '@/lib/gemini'
import { tmdbSearch } from '@/lib/tmdb'

// TMDB search result interface
interface TMDBSearchResult {
  id: number
  media_type: 'movie' | 'tv'
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  poster_path?: string | null
  backdrop_path?: string | null
  overview?: string
  vote_average?: number
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    const body = await request.json() as RecommendationRequest
    
    // Handle smart search query conversion
    if (body.convertToSearchQuery) {
      const searchQuery = await geminiService.generateSmartSearchQuery(body.specificRequest || '')
      return NextResponse.json({
        success: true,
        data: {
          searchQuery: searchQuery
        }
      })
    }
    
    // Generate AI recommendations using Gemini
    const aiRecommendations = await geminiService.generateRecommendations(body)
    
    // Enhance recommendations with TMDB data
    const enhancedRecommendations = await Promise.all(
      aiRecommendations.map(async (recommendation) => {
        try {
          // Search for the movie/show in TMDB
          const searchResults = await tmdbSearch.multi(recommendation.title, 1)
          
          let tmdbData = null
          if (searchResults.results && searchResults.results.length > 0) {
            // Find the best match (preferably with matching year)
            const exactMatch = searchResults.results.find((result: TMDBSearchResult) => {
              const resultYear = result.release_date 
                ? new Date(result.release_date).getFullYear()
                : result.first_air_date 
                ? new Date(result.first_air_date).getFullYear()
                : null
              
              return recommendation.year ? resultYear === recommendation.year : true
            })
            
            tmdbData = exactMatch || searchResults.results[0]
          }
          
          return {
            ...recommendation,
            tmdbData: tmdbData ? {
              id: tmdbData.id,
              title: tmdbData.title || tmdbData.name,
              overview: tmdbData.overview,
              poster_path: tmdbData.poster_path,
              backdrop_path: tmdbData.backdrop_path,
              vote_average: tmdbData.vote_average,
              release_date: tmdbData.release_date || tmdbData.first_air_date,
              media_type: tmdbData.media_type || (tmdbData.title ? 'movie' : 'tv'),
              genre_ids: tmdbData.genre_ids
            } : null
          }
        } catch (error) {
          console.error(`Failed to fetch TMDB data for ${recommendation.title}:`, error)
          return recommendation
        }
      })
    )
    
    return NextResponse.json({
      success: true,
      data: {
        recommendations: enhancedRecommendations,
        requestContext: body,
        userId: session?.user?.id || null,
        generatedAt: new Date().toISOString()
      }
    })
    
  } catch (error) {
    console.error('Recommendations API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate recommendations',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const mood = searchParams.get('mood') || 'relaxed'
    const genre = searchParams.get('genre')
    const decade = searchParams.get('decade')
    
    // Create a basic recommendation request
    const validMoods = ['relaxed', 'happy', 'sad', 'excited', 'adventurous', 'romantic', 'thrilled', 'nostalgic', 'curious'] as const
    type ValidMood = typeof validMoods[number]
    const isValidMood = (value: string): value is ValidMood => validMoods.includes(value as ValidMood)
    const validMood: ValidMood = isValidMood(mood) ? mood : 'relaxed'
    
    const recommendationRequest: RecommendationRequest = {
      currentMood: validMood,
      userPreferences: {
        favoriteGenres: genre ? [genre] : undefined,
        preferredDecades: decade ? [decade] : undefined
      },
      contextualInfo: {
        timeOfDay: getTimeOfDay(),
        dayOfWeek: isWeekend() ? 'weekend' : 'weekday',
        season: getCurrentSeason()
      }
    }
    
    const aiRecommendations = await geminiService.generateRecommendations(recommendationRequest)
    
    // Filter by type and enhance with TMDB data
    const enhancedRecommendations = await Promise.all(
      aiRecommendations.map(async (recommendation) => {
        try {
          const searchResults = await tmdbSearch.multi(recommendation.title, 1)
          let tmdbData = null
          
          if (searchResults.results && searchResults.results.length > 0) {
            tmdbData = searchResults.results[0]
          }
          
          return {
            ...recommendation,
            tmdbData: tmdbData ? {
              id: tmdbData.id,
              title: tmdbData.title || tmdbData.name,
              overview: tmdbData.overview,
              poster_path: tmdbData.poster_path,
              backdrop_path: tmdbData.backdrop_path,
              vote_average: tmdbData.vote_average,
              release_date: tmdbData.release_date || tmdbData.first_air_date,
              media_type: tmdbData.media_type || (tmdbData.title ? 'movie' : 'tv'),
              genre_ids: tmdbData.genre_ids
            } : null
          }
        } catch {
          return recommendation
        }
      })
    )
    
    return NextResponse.json({
      success: true,
      data: {
        recommendations: enhancedRecommendations,
        requestContext: recommendationRequest
      }
    })
    
  } catch (error) {
    console.error('GET Recommendations error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate recommendations' 
      },
      { status: 500 }
    )
  }
}

// Utility functions
function getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'late-night' {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'late-night'
}

function isWeekend(): boolean {
  const day = new Date().getDay()
  return day === 0 || day === 6
}

function getCurrentSeason(): 'spring' | 'summer' | 'fall' | 'winter' {
  const month = new Date().getMonth()
  if (month >= 2 && month <= 4) return 'spring'
  if (month >= 5 && month <= 7) return 'summer'
  if (month >= 8 && month <= 10) return 'fall'
  return 'winter'
}