import {visible} from '@/lib/access'
import { NextRequest, NextResponse } from 'next/server'
import { tmdbMovies } from '@/lib/tmdb'
import { prisma } from '@/lib/prisma'

interface SpokenLanguage {
  name: string
}

interface ProductionCountry {
  name: string
}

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
          reviews: {where:visible,
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true, username: true } } }
          }
        }
      })

      // Auto-save movie to database if it doesn't exist
      if (!dbMovie) {
        try {
          dbMovie = await prisma.movie.upsert({
            where: { tmdbId: movieId },
            create: {
              tmdbId: movieId,
              title: movieDetails.title,
              originalTitle: movieDetails.original_title,
              overview: movieDetails.overview || '',
              posterPath: movieDetails.poster_path,
              backdropPath: movieDetails.backdrop_path,
              releaseDate: movieDetails.release_date ? new Date(movieDetails.release_date) : null,
              runtime: movieDetails.runtime,
              tagline: movieDetails.tagline,
              ...(movieDetails.imdb_id && { imdbId: movieDetails.imdb_id }),
              budget: movieDetails.budget,
              revenue: movieDetails.revenue,
              languages: movieDetails.spoken_languages?.map((lang: SpokenLanguage) => lang.name) || [],
              countries: movieDetails.production_countries?.map((country: ProductionCountry) => country.name) || [],
              popularity: movieDetails.popularity
            },
            update: {
              title: movieDetails.title,
              originalTitle: movieDetails.original_title,
              overview: movieDetails.overview || '',
              posterPath: movieDetails.poster_path,
              backdropPath: movieDetails.backdrop_path,
              releaseDate: movieDetails.release_date ? new Date(movieDetails.release_date) : null,
              runtime: movieDetails.runtime,
              tagline: movieDetails.tagline,
              ...(movieDetails.imdb_id && { imdbId: movieDetails.imdb_id }),
              budget: movieDetails.budget,
              revenue: movieDetails.revenue,
              languages: movieDetails.spoken_languages?.map((lang: SpokenLanguage) => lang.name) || [],
              countries: movieDetails.production_countries?.map((country: ProductionCountry) => country.name) || [],
              popularity: movieDetails.popularity
            },
            include: {
              ratings: {
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: { user: { select: { name: true, username: true } } }
              },
              reviews: {where:visible,
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: { user: { select: { name: true, username: true } } }
              }
            }
          })
          console.log(`Auto-saved movie "${movieDetails.title}" to database with TMDB ID: ${movieId}`)
        } catch (saveError) {
          console.log('Failed to auto-save movie to database:', saveError)
          // Continue without database movie if save fails
        }
      }
    } catch (error) {
      console.log('Database operation failed:', error)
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
        message:'Unable to load title details'
      },
      { status: 500 }
    )
  }
}