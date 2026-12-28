import { NextRequest, NextResponse } from 'next/server'
import { tmdbTrending } from '@/lib/tmdb'

// Trending result interface
interface TrendingItem {
  id: number
  media_type: string
  popularity?: number
  adult?: boolean
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  release_date?: string
  first_air_date?: string
  vote_average?: number
  vote_count?: number
  genre_ids?: number[]
  origin_country?: string[]
  profile_path?: string | null
  known_for_department?: string
  known_for?: TrendingItem[]
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const mediaType = searchParams.get('type') || 'all' // all, movie, tv, person
    const timeWindow = searchParams.get('time') || 'week' // day, week

    const data = await tmdbTrending.get(
      mediaType as 'all' | 'movie' | 'tv' | 'person',
      timeWindow as 'day' | 'week'
    )

    // Transform trending results
    const transformedResults = data.results?.map((item: TrendingItem) => {
      const baseItem = {
        tmdbId: item.id,
        mediaType: item.media_type,
        popularity: item.popularity || 0,
        adult: item.adult || false,
        trending: true
      }

      // Handle different media types
      switch (item.media_type) {
        case 'movie':
          return {
            ...baseItem,
            id: item.id,
            title: item.title,
            original_title: item.original_title,
            overview: item.overview,
            release_date: item.release_date,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
            vote_average: item.vote_average || 0,
            vote_count: item.vote_count || 0,
            genre_ids: item.genre_ids || [],
            media_type: item.media_type
          }
        
        case 'tv':
          return {
            ...baseItem,
            id: item.id,
            name: item.name,
            original_name: item.original_name,
            overview: item.overview,
            first_air_date: item.first_air_date,
            poster_path: item.poster_path,
            backdrop_path: item.backdrop_path,
            vote_average: item.vote_average || 0,
            vote_count: item.vote_count || 0,
            genre_ids: item.genre_ids || [],
            origin_country: item.origin_country || [],
            media_type: item.media_type
          }
        
        case 'person':
          return {
            ...baseItem,
            id: item.id,
            name: item.name,
            profile_path: item.profile_path,
            known_for_department: item.known_for_department,
            known_for: item.known_for?.slice(0, 3)?.map((knownItem: TrendingItem) => ({
              id: knownItem.id,
              media_type: knownItem.media_type,
              title: knownItem.title || knownItem.name,
              poster_path: knownItem.poster_path,
              release_date: knownItem.release_date || knownItem.first_air_date
            })) || [],
            media_type: item.media_type
          }
        
        default:
          return baseItem
      }
    }) || []

    return NextResponse.json({
      success: true,
      data: {
        results: transformedResults,
        mediaType,
        timeWindow,
        totalResults: data.total_results
      }
    })

  } catch (error) {
    console.error('Trending API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch trending content',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}