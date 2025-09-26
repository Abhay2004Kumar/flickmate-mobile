import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { tmdbMovies } from '@/lib/tmdb'

// TMDB API response interfaces
interface TMDBLanguage {
  iso_639_1: string
  name: string
}

interface TMDBCountry {
  iso_3166_1: string
  name: string
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const userId = session.user.id

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID not found' },
        { status: 400 }
      )
    }

    // Fetch user's favorites entry (now there's only one per user)
    const favoritesEntry = await prisma.favoriteEntry.findUnique({
      where: { userId }
    })

    if (!favoritesEntry) {
      return NextResponse.json({
        success: true,
        data: []
      })
    }

    console.log('❤️ User favorites entry:', {
      movieIds: favoritesEntry.movieIds.length,
      tvShowIds: favoritesEntry.tvShowIds.length
    })

    // Fetch all movies and TV shows from the arrays
    const [movies, tvShows] = await Promise.all([
      // Fetch movies
      favoritesEntry.movieIds.length > 0 ? prisma.movie.findMany({
        where: { id: { in: favoritesEntry.movieIds } }
      }) : [],
      // Fetch TV shows  
      favoritesEntry.tvShowIds.length > 0 ? prisma.tVShow.findMany({
        where: { id: { in: favoritesEntry.tvShowIds } }
      }) : []
    ])

    console.log('❤️ Found movies:', movies.length, 'TV shows:', tvShows.length)

    // Format the response to match client expectations
    const favoritesData = [
      // Movies
      ...movies.map(movie => ({
        id: movie.tmdbId || 0,
        title: movie.title,
        poster_path: movie.posterPath,
        backdrop_path: movie.backdropPath,
        overview: movie.overview || '',
        media_type: 'movie',
        release_date: movie.releaseDate?.toISOString().split('T')[0] || '',
        vote_average: 7.5,
        genre_ids: movie.genreIds || [],
        runtime: movie.runtime,
        status: movie.status,
        addedAt: favoritesEntry.createdAt.toISOString(),
        databaseId: movie.id
      })),
      // TV Shows
      ...tvShows.map(tvShow => ({
        id: tvShow.tmdbId || 0,
        title: tvShow.name,
        name: tvShow.name,
        poster_path: tvShow.posterPath,
        backdrop_path: tvShow.backdropPath,
        overview: tvShow.overview || '',
        media_type: 'tv',
        first_air_date: tvShow.firstAirDate?.toISOString().split('T')[0] || '',
        vote_average: 7.5,
        genre_ids: tvShow.genreIds || [],
        number_of_seasons: tvShow.numberOfSeasons,
        number_of_episodes: tvShow.numberOfEpisodes,
        status: tvShow.status,
        addedAt: favoritesEntry.createdAt.toISOString(),
        databaseId: tvShow.id
      }))
    ]

    console.log('❤️ Formatted favorites data:', favoritesData.length, 'items')

    return NextResponse.json({
      success: true,
      data: favoritesData
    })
  } catch (error) {
    console.error('Favorites fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch favorites' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { movieId, tvShowId, mediaType } = body
    const userId = session.user.id

    console.log('❤️ Adding to favorites:', { userId, movieId, tvShowId, mediaType })

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID not found' },
        { status: 400 }
      )
    }

    if (!movieId && !tvShowId) {
      return NextResponse.json(
        { success: false, error: 'Either movieId or tvShowId is required' },
        { status: 400 }
      )
    }

    // Convert TMDB IDs to database IDs and get content type
    let databaseId: string
    let contentType: 'MOVIE' | 'TV_SHOW'

    if (movieId) {
      const movie = await prisma.movie.findUnique({
        where: { tmdbId: parseInt(movieId.toString()) }
      })
      if (!movie) {
        // Try to fetch and create the movie first
        const tmdbMovie = await tmdbMovies.getDetails(parseInt(movieId.toString()))
        
        if (!tmdbMovie || !tmdbMovie.id) {
          return NextResponse.json(
            { success: false, error: 'Movie not found' },
            { status: 404 }
          )
        }

        // Map TMDB status to ContentStatus enum
        const mapStatus = (tmdbStatus: string) => {
          const statusMap: { [key: string]: string } = {
            'Rumored': 'RUMORED',
            'Planned': 'PLANNED', 
            'In Production': 'IN_PRODUCTION',
            'Post Production': 'POST_PRODUCTION',
            'Released': 'RELEASED',
            'Canceled': 'CANCELED',
            'Cancelled': 'CANCELED'
          }
          return statusMap[tmdbStatus] || 'PLANNED'
        }

        try {
          const createdMovie = await prisma.movie.create({
            data: {
              tmdbId: tmdbMovie.id,
              ...(tmdbMovie.imdb_id && { imdbId: tmdbMovie.imdb_id }), // Only include imdbId if it exists
              title: tmdbMovie.title,
              overview: tmdbMovie.overview || '',
              releaseDate: tmdbMovie.release_date ? new Date(tmdbMovie.release_date) : null,
              runtime: tmdbMovie.runtime || 0,
              budget: tmdbMovie.budget || 0,
              revenue: tmdbMovie.revenue || 0,
              status: mapStatus(tmdbMovie.status || 'Planned'),
              posterPath: tmdbMovie.poster_path || '',
              backdropPath: tmdbMovie.backdrop_path || '',
              genreIds: [], // TODO: Map TMDB genre IDs to Genre ObjectIds
              languages: tmdbMovie.spoken_languages?.map((l: TMDBLanguage) => l.iso_639_1) || [],
              countries: tmdbMovie.production_countries?.map((c: TMDBCountry) => c.iso_3166_1) || [],
              averageRating: tmdbMovie.vote_average || 0,
              totalRatings: tmdbMovie.vote_count || 0,
              popularity: tmdbMovie.popularity || 0
            }
          })
          databaseId = createdMovie.id
          console.log('❤️ Created new movie for favorites:', createdMovie.id)
        } catch (createError: unknown) {
          if (createError && typeof createError === 'object' && 'code' in createError && createError.code === 'P2002') {
            // Unique constraint violation, try to find existing movie by imdbId or tmdbId
            console.log('❤️ Unique constraint violation, looking for existing movie...')
            const existingMovie = await prisma.movie.findFirst({
              where: {
                OR: [
                  { tmdbId: tmdbMovie.id },
                  ...(tmdbMovie.imdb_id ? [{ imdbId: tmdbMovie.imdb_id }] : [])
                ]
              }
            })
            
            if (existingMovie) {
              databaseId = existingMovie.id
              console.log('❤️ Found existing conflicting movie:', existingMovie.id)
            } else {
              console.error('❤️ Could not resolve movie conflict:', createError)
              return NextResponse.json(
                { success: false, error: 'Failed to create movie due to data conflict' },
                { status: 500 }
              )
            }
          } else {
            throw createError // Re-throw non-constraint errors
          }
        }
      } else {
        databaseId = movie.id
      }
      contentType = 'MOVIE'
    } else {
      const tvShow = await prisma.tVShow.findUnique({
        where: { tmdbId: parseInt(tvShowId!) }
      })
      if (!tvShow) {
        return NextResponse.json(
          { success: false, error: 'TV Show not found in database' },
          { status: 404 }
        )
      }
      databaseId = tvShow.id
      contentType = 'TV_SHOW'
    }

    // Get or create user's favorites entry
    const existingEntry = await prisma.favoriteEntry.findUnique({
      where: { userId }
    })

    let favoritesEntry
    if (existingEntry) {
      // Check if already exists
      if (contentType === 'MOVIE' && existingEntry.movieIds.includes(databaseId)) {
        return NextResponse.json(
          { success: false, error: 'Movie already in favorites', alreadyExists: true },
          { status: 409 }
        )
      }
      
      if (contentType === 'TV_SHOW' && existingEntry.tvShowIds.includes(databaseId)) {
        return NextResponse.json(
          { success: false, error: 'TV Show already in favorites', alreadyExists: true },
          { status: 409 }
        )
      }

      // Add to existing array
      const updateData = contentType === 'MOVIE' 
        ? { movieIds: { push: databaseId } }
        : { tvShowIds: { push: databaseId } }

      favoritesEntry = await prisma.favoriteEntry.update({
        where: { userId },
        data: updateData
      })

      console.log('❤️ Added to existing favorites entry')
    } else {
      // Create new entry
      const createData = contentType === 'MOVIE' 
        ? { userId, movieIds: [databaseId], tvShowIds: [] }
        : { userId, movieIds: [], tvShowIds: [databaseId] }

      favoritesEntry = await prisma.favoriteEntry.create({
        data: createData
      })

      console.log('❤️ Created new favorites entry')
    }

    return NextResponse.json({
      success: true,
      message: 'Added to favorites successfully',
      data: {
        id: favoritesEntry.id,
        addedAt: favoritesEntry.updatedAt.toISOString()
      }
    })
  } catch (error) {
    console.error('Add to favorites error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to add to favorites' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const movieId = searchParams.get('movieId')  // TMDB ID
    const tvShowId = searchParams.get('tvShowId') // TMDB ID
    const userId = session.user.id

    console.log('❤️ Removing from favorites:', { userId, movieId, tvShowId })

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID not found' },
        { status: 400 }
      )
    }

    if (!movieId && !tvShowId) {
      return NextResponse.json(
        { success: false, error: 'Either movieId or tvShowId is required' },
        { status: 400 }
      )
    }

    // Convert TMDB IDs to database IDs
    let databaseId: string
    let contentType: 'MOVIE' | 'TV_SHOW'

    if (movieId) {
      const movie = await prisma.movie.findUnique({
        where: { tmdbId: parseInt(movieId) }
      })
      if (!movie) {
        console.log('❤️ DELETE: Movie not found for TMDB ID:', movieId)
        return NextResponse.json(
          { success: false, error: 'Movie not found' },
          { status: 404 }
        )
      }
      databaseId = movie.id
      contentType = 'MOVIE'
      console.log('❤️ DELETE: Found movie to remove - TMDB:', movieId, 'DB ID:', databaseId)
    } else {
      const tvShow = await prisma.tVShow.findUnique({
        where: { tmdbId: parseInt(tvShowId!) }
      })
      if (!tvShow) {
        console.log('❤️ DELETE: TV Show not found for TMDB ID:', tvShowId)
        return NextResponse.json(
          { success: false, error: 'TV Show not found' },
          { status: 404 }
        )
      }
      databaseId = tvShow.id
      contentType = 'TV_SHOW'
      console.log('❤️ DELETE: Found TV show to remove - TMDB:', tvShowId, 'DB ID:', databaseId)
    }

    // Get user's favorites entry
    const favoritesEntry = await prisma.favoriteEntry.findUnique({
      where: { userId }
    })

    if (!favoritesEntry) {
      return NextResponse.json(
        { success: false, error: 'No favorites found for user' },
        { status: 404 }
      )
    }

    // Remove from the appropriate array
    const updateData = contentType === 'MOVIE' 
      ? { movieIds: favoritesEntry.movieIds.filter(id => id !== databaseId) }
      : { tvShowIds: favoritesEntry.tvShowIds.filter(id => id !== databaseId) }

    // Check if the item was actually in the array
    const originalArray = contentType === 'MOVIE' ? favoritesEntry.movieIds : favoritesEntry.tvShowIds
    if (!originalArray.includes(databaseId)) {
      return NextResponse.json(
        { success: false, error: 'Item not found in favorites' },
        { status: 404 }
      )
    }

    const updatedEntry = await prisma.favoriteEntry.update({
      where: { userId },
      data: updateData
    })

    console.log('❤️ Removed from favorites successfully')

    return NextResponse.json({
      success: true,
      message: 'Removed from favorites successfully',
      data: {
        id: updatedEntry.id,
        removedAt: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('Remove from favorites error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to remove from favorites' },
      { status: 500 }
    )
  }
}