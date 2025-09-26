import { NextRequest, NextResponse } from 'next/server'
import { tmdbTV, getImageUrl } from '@/lib/tmdb'
import { prisma } from '@/lib/prisma'

// Interface for TMDB TV show data
interface TMDBTVShow {
  id: number
  name: string
  original_name: string
  overview: string
  first_air_date: string
  poster_path: string | null
  backdrop_path: string | null
  genre_ids: number[]
  original_language: string
  vote_average: number
  vote_count: number
  popularity: number
  origin_country: string[]
  adult?: boolean
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const category = searchParams.get('category') || 'popular'

    let data
    
    switch (category) {
      case 'popular':
        data = await tmdbTV.getPopular(page)
        break
      case 'airing_today':
        data = await tmdbTV.getAiringToday(page)
        break
      case 'on_the_air':
        data = await tmdbTV.getOnTheAir(page)
        break
      case 'top_rated':
        data = await tmdbTV.getTopRated(page)
        break
      default:
        data = await tmdbTV.getPopular(page)
    }

    // Transform TMDB data to match our schema and add image URLs
    const transformedTVShows = data.results?.map((show: TMDBTVShow) => ({
      tmdbId: show.id,
      name: show.name,
      originalName: show.original_name,
      overview: show.overview,
      firstAirDate: show.first_air_date ? new Date(show.first_air_date) : null,
      posterPath: show.poster_path,
      backdropPath: show.backdrop_path,
      genreIds: show.genre_ids || [],
      languages: show.original_language ? [show.original_language] : [],
      countries: show.origin_country || [],
      averageRating: show.vote_average || 0,
      totalRatings: show.vote_count || 0,
      popularity: show.popularity || 0,
      // Add processed image URLs
      posterUrl: show.poster_path ? getImageUrl(show.poster_path, 'poster', 'medium') : null,
      backdropUrl: show.backdrop_path ? getImageUrl(show.backdrop_path, 'backdrop', 'large') : null,
      adult: show.adult || false
    })) || []

    return NextResponse.json({
      success: true,
      data: {
        tvShows: transformedTVShows,
        page: data.page,
        totalPages: data.total_pages,
        totalResults: data.total_results
      }
    })

  } catch (error) {
    console.error('TV Shows API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch TV shows',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tmdbId, name, overview, posterPath, backdropPath, firstAirDate, voteAverage, genreIds } = body

    // Check if TV show already exists
    let tvShow = await prisma.tVShow.findUnique({
      where: { tmdbId }
    })

    if (!tvShow) {
      // Create new TV show in database
      tvShow = await prisma.tVShow.create({
        data: {
          tmdbId,
          name,
          overview,
          posterPath,
          backdropPath,
          firstAirDate,
          averageRating: voteAverage,
          genreIds,
          // Add other required fields with defaults
          originalName: name,
          numberOfSeasons: 0,
          numberOfEpisodes: 0,
          episodeRunTime: [],
          status: 'ENDED',
          type: 'Scripted',
          tagline: ''
        }
      })
    }

    return NextResponse.json({
      success: true,
      data: tvShow
    })

  } catch (error) {
    console.error('TV Show creation error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create TV show',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}