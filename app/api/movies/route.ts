import { NextRequest, NextResponse } from 'next/server'
import { tmdbMovies, getImageUrl } from '@/lib/tmdb'

interface TMDBMovieResult {
  id: number
  title: string
  original_title: string
  overview: string
  release_date: string | null
  poster_path: string | null
  backdrop_path: string | null
  genre_ids: number[]
  original_language: string
  vote_average: number
  vote_count: number
  popularity: number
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
        data = await tmdbMovies.getPopular(page)
        break
      case 'now_playing':
        data = await tmdbMovies.getNowPlaying(page)
        break
      case 'top_rated':
        data = await tmdbMovies.getTopRated(page)
        break
      case 'upcoming':
        data = await tmdbMovies.getUpcoming(page)
        break
      default:
        data = await tmdbMovies.getPopular(page)
    }

    // Transform TMDB data to match our schema and add image URLs
    const transformedMovies = data.results?.map((movie: TMDBMovieResult) => ({
      tmdbId: movie.id,
      title: movie.title,
      originalTitle: movie.original_title,
      overview: movie.overview,
      releaseDate: movie.release_date ? new Date(movie.release_date) : null,
      posterPath: movie.poster_path,
      backdropPath: movie.backdrop_path,
      genreIds: movie.genre_ids || [],
      languages: movie.original_language ? [movie.original_language] : [],
      averageRating: movie.vote_average || 0,
      totalRatings: movie.vote_count || 0,
      popularity: movie.popularity || 0,
      // Add processed image URLs
      posterUrl: movie.poster_path ? getImageUrl(movie.poster_path, 'poster', 'medium') : null,
      backdropUrl: movie.backdrop_path ? getImageUrl(movie.backdrop_path, 'backdrop', 'large') : null,
      adult: movie.adult || false
    })) || []

    return NextResponse.json({
      success: true,
      data: {
        movies: transformedMovies,
        page: data.page,
        totalPages: data.total_pages,
        totalResults: data.total_results
      }
    })

  } catch (error) {
    console.error('Movies API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch movies',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}