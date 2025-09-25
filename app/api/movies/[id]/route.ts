import { NextRequest, NextResponse } from 'next/server'
import { tmdbMovies, getImageUrl } from '@/lib/tmdb'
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

    // Transform the data
    const transformedMovie = {
      tmdbId: movieDetails.id,
      imdbId: movieDetails.imdb_id,
      title: movieDetails.title,
      originalTitle: movieDetails.original_title,
      overview: movieDetails.overview,
      tagline: movieDetails.tagline,
      releaseDate: movieDetails.release_date ? new Date(movieDetails.release_date) : null,
      runtime: movieDetails.runtime,
      budget: movieDetails.budget,
      revenue: movieDetails.revenue,
      status: movieDetails.status,
      posterPath: movieDetails.poster_path,
      backdropPath: movieDetails.backdrop_path,
      genres: movieDetails.genres || [],
      languages: movieDetails.spoken_languages?.map((lang: any) => lang.iso_639_1) || [],
      countries: movieDetails.production_countries?.map((country: any) => country.iso_3166_1) || [],
      averageRating: movieDetails.vote_average || 0,
      totalRatings: movieDetails.vote_count || 0,
      popularity: movieDetails.popularity || 0,
      adult: movieDetails.adult || false,
      
      // Processed URLs
      posterUrl: getImageUrl(movieDetails.poster_path, 'poster', 'large'),
      backdropUrl: getImageUrl(movieDetails.backdrop_path, 'backdrop', 'original'),
      
      // Cast and Crew
      cast: movieDetails.credits?.cast?.slice(0, 20)?.map((person: any) => ({
        tmdbId: person.id,
        name: person.name,
        character: person.character,
        order: person.order,
        profilePath: person.profile_path,
        profileUrl: getImageUrl(person.profile_path, 'profile', 'medium')
      })) || [],
      
      crew: movieDetails.credits?.crew?.filter((person: any) => 
        ['Director', 'Producer', 'Executive Producer', 'Screenplay', 'Writer'].includes(person.job)
      )?.map((person: any) => ({
        tmdbId: person.id,
        name: person.name,
        job: person.job,
        department: person.department,
        profilePath: person.profile_path,
        profileUrl: getImageUrl(person.profile_path, 'profile', 'medium')
      })) || [],
      
      // Videos (trailers, etc.)
      videos: movieDetails.videos?.results?.filter((video: any) => 
        video.site === 'YouTube' && video.type === 'Trailer'
      )?.slice(0, 5)?.map((video: any) => ({
        key: video.key,
        name: video.name,
        type: video.type,
        site: video.site,
        url: `https://www.youtube.com/watch?v=${video.key}`
      })) || [],
      
      // Images
      images: {
        backdrops: movieDetails.images?.backdrops?.slice(0, 10)?.map((image: any) => ({
          filePath: image.file_path,
          url: getImageUrl(image.file_path, 'backdrop', 'large'),
          aspectRatio: image.aspect_ratio,
          height: image.height,
          width: image.width,
          voteAverage: image.vote_average
        })) || [],
        posters: movieDetails.images?.posters?.slice(0, 10)?.map((image: any) => ({
          filePath: image.file_path,
          url: getImageUrl(image.file_path, 'poster', 'large'),
          aspectRatio: image.aspect_ratio,
          height: image.height,
          width: image.width,
          voteAverage: image.vote_average
        })) || []
      },
      
      // Similar movies
      similar: movieDetails.similar?.results?.slice(0, 12)?.map((movie: any) => ({
        tmdbId: movie.id,
        title: movie.title,
        posterPath: movie.poster_path,
        posterUrl: getImageUrl(movie.poster_path, 'poster', 'medium'),
        releaseDate: movie.release_date,
        averageRating: movie.vote_average
      })) || [],
      
      // Recommendations
      recommendations: movieDetails.recommendations?.results?.slice(0, 12)?.map((movie: any) => ({
        tmdbId: movie.id,
        title: movie.title,
        posterPath: movie.poster_path,
        posterUrl: getImageUrl(movie.poster_path, 'poster', 'medium'),
        releaseDate: movie.release_date,
        averageRating: movie.vote_average
      })) || []
    }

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