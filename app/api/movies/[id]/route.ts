import { NextRequest, NextResponse } from 'next/server'
import { tmdbMovies } from '@/lib/tmdb'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const movieId = parseInt(id)
    
    if (isNaN(movieId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid movie ID' },
        { status: 400 }
      )
    }

    // Get movie details with additional data
    const movieDetails = await tmdbMovies.getDetails(movieId, [
      'credits',
      'videos',
      'images',
      'recommendations',
      'similar'
    ])

    // The movie details are used directly in the response below

    // Check if movie exists in our database and get user ratings/reviews
    let dbMovie = null
    try {
      dbMovie = await prisma.movie.findUnique({
        where: { tmdbId: movieId },
        include: {
          ratings: {
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true, username: true } } }
          },
          reviews: {
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true, username: true } } }
          }
        }
      })
    } catch (error) {
      console.log('Database query failed (movie might not exist in DB yet):', error)
    }

    return NextResponse.json({
      success: true,
      data: {
        // Raw TMDB data for frontend compatibility
        id: movieDetails.id,
        title: movieDetails.title,
        overview: movieDetails.overview,
        poster_path: movieDetails.poster_path,
        backdrop_path: movieDetails.backdrop_path,
        release_date: movieDetails.release_date,
        runtime: movieDetails.runtime,
        vote_average: movieDetails.vote_average,
        vote_count: movieDetails.vote_count,
        tagline: movieDetails.tagline,
        imdb_id: movieDetails.imdb_id,
        homepage: movieDetails.homepage,
        budget: movieDetails.budget,
        revenue: movieDetails.revenue,
        genres: movieDetails.genres || [],
        production_companies: movieDetails.production_companies || [],
        videos: movieDetails.videos,
        credits: movieDetails.credits,
        
        // Database data
        userRatings: dbMovie?.ratings || [],
        userReviews: dbMovie?.reviews || [],
        inDatabase: !!dbMovie
      }
    })

  } catch (error) {
    console.error('Movie details API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch movie details',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}