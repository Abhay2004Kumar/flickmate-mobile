import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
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

    // Fetch user's watchlist entry (now there's only one per user)
    const watchlistEntry = await prisma.watchlistEntry.findUnique({
      where: { userId }
    })

    if (!watchlistEntry) {
      return NextResponse.json({
        success: true,
        data: []
      })
    }

    console.log('📋 User watchlist entry:', {
      movieIds: watchlistEntry.movieIds.length,
      tvShowIds: watchlistEntry.tvShowIds.length
    })

    // Fetch all movies and TV shows from the arrays
    const [movies, tvShows] = await Promise.all([
      // Fetch movies
      watchlistEntry.movieIds.length > 0 ? prisma.movie.findMany({
        where: { id: { in: watchlistEntry.movieIds } }
      }) : [],
      // Fetch TV shows  
      watchlistEntry.tvShowIds.length > 0 ? prisma.tVShow.findMany({
        where: { id: { in: watchlistEntry.tvShowIds } }
      }) : []
    ])

    console.log('📋 Found movies:', movies.length, 'TV shows:', tvShows.length)

    // Transform to expected format
    const watchlistData = [
      // Transform movies
      ...movies.map(movie => ({
        id: movie.tmdbId || 0,
        title: movie.title,
        poster_path: movie.posterPath,
        backdrop_path: movie.backdropPath,
        overview: movie.overview || '',
        media_type: 'movie' as const,
        release_date: movie.releaseDate?.toISOString().split('T')[0] || '',
        vote_average: movie.averageRating || 0,
        genre_ids: movie.genreIds || [],
        addedAt: watchlistEntry.createdAt.toISOString(),
        priority: 'medium' as const,
        watched: false
      })),
      // Transform TV shows
      ...tvShows.map(tvShow => ({
        id: tvShow.tmdbId || 0,
        title: tvShow.name,
        name: tvShow.name,
        poster_path: tvShow.posterPath,
        backdrop_path: tvShow.backdropPath,
        overview: tvShow.overview || '',
        media_type: 'tv' as const,
        first_air_date: tvShow.firstAirDate?.toISOString().split('T')[0] || '',
        vote_average: tvShow.averageRating || 0,
        genre_ids: tvShow.genreIds || [],
        addedAt: watchlistEntry.createdAt.toISOString(),
        priority: 'medium' as const,
        watched: false
      }))
    ]

    return NextResponse.json({
      success: true,
      data: watchlistData
    })
  } catch (error) {
    console.error('Watchlist fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch watchlist' },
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

    let dbMovieId = null
    let dbTvShowId = null

    // Find or create Movie record if movieId provided (movieId is TMDB ID)
    if (movieId) {
      let movie = await prisma.movie.findUnique({
        where: { tmdbId: parseInt(movieId.toString()) }
      })

      if (!movie) {
        // Create movie from TMDB data
        const { tmdbMovies } = await import('@/lib/tmdb')
        try {
          const tmdbMovie = await tmdbMovies.getDetails(parseInt(movieId.toString()))
          
          // Map TMDB status to ContentStatus enum
          const mapStatus = (tmdbStatus: string) => {
            const statusMap: { [key: string]: any } = {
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
          
          movie = await prisma.movie.create({
            data: {
              tmdbId: tmdbMovie.id,
              imdbId: tmdbMovie.imdb_id,
              title: tmdbMovie.title,
              originalTitle: tmdbMovie.original_title,
              overview: tmdbMovie.overview || '',
              tagline: tmdbMovie.tagline || '',
              releaseDate: tmdbMovie.release_date ? new Date(tmdbMovie.release_date) : null,
              runtime: tmdbMovie.runtime || 0,
              budget: tmdbMovie.budget || 0,
              revenue: tmdbMovie.revenue || 0,
              status: mapStatus(tmdbMovie.status || 'Planned'),
              posterPath: tmdbMovie.poster_path,
              backdropPath: tmdbMovie.backdrop_path,
              genreIds: [], // TODO: Map TMDB genre IDs to Genre ObjectIds
              languages: tmdbMovie.spoken_languages?.map((l: any) => l.iso_639_1) || [],
              countries: tmdbMovie.production_countries?.map((c: any) => c.iso_3166_1) || [],
              averageRating: tmdbMovie.vote_average || 0,
              totalRatings: tmdbMovie.vote_count || 0,
              popularity: tmdbMovie.popularity || 0
            }
          })
          console.log('✅ Created new movie:', movie.title, 'DB ID:', movie.id, 'TMDB ID:', movie.tmdbId)
        } catch (tmdbError) {
          console.error('Failed to fetch from TMDB:', tmdbError)
          return NextResponse.json(
            { success: false, error: 'Failed to fetch movie details' },
            { status: 400 }
          )
        }
      } else {
        console.log('✅ Found existing movie:', movie.title, 'DB ID:', movie.id, 'TMDB ID:', movie.tmdbId)
      }
      
      dbMovieId = movie.id  // Use database ID, not TMDB ID
    }

    // TODO: Add similar logic for TV shows if needed
    if (tvShowId) {
      // For now, handle tvShows similarly - this would need tmdbTV import
      dbTvShowId = tvShowId // Temporary - should be fixed later
    }

    // Get or create user's watchlist entry
    let watchlistEntry = await prisma.watchlistEntry.findUnique({
      where: { userId }
    })

    if (!watchlistEntry) {
      // Create new watchlist entry for user
      watchlistEntry = await prisma.watchlistEntry.create({
        data: {
          userId,
          movieIds: [],
          tvShowIds: []
        }
      })
      console.log('✅ Created new watchlist entry for user')
    }

    // Check if item already exists in arrays
    const movieAlreadyExists = dbMovieId && watchlistEntry.movieIds.includes(dbMovieId)
    const tvShowAlreadyExists = dbTvShowId && watchlistEntry.tvShowIds.includes(dbTvShowId)

    if (movieAlreadyExists || tvShowAlreadyExists) {
      console.log('🚫 Item already in watchlist')
      return NextResponse.json(
        { success: false, error: 'Item already in watchlist', alreadyExists: true },
        { status: 409 }
      )
    }

    // Add to appropriate array
    const updateData: any = {}
    
    if (dbMovieId) {
      updateData.movieIds = {
        push: dbMovieId
      }
      console.log('🎬 Adding movie to watchlist:', dbMovieId)
    }
    
    if (dbTvShowId) {
      updateData.tvShowIds = {
        push: dbTvShowId
      }
      console.log('📺 Adding TV show to watchlist:', dbTvShowId)
    }

    // Update the watchlist entry
    const updatedEntry = await prisma.watchlistEntry.update({
      where: { userId },
      data: updateData
    })

    console.log('✅ Updated watchlist entry:', {
      totalMovies: updatedEntry.movieIds.length,
      totalTvShows: updatedEntry.tvShowIds.length
    })

    return NextResponse.json({
      success: true,
      message: 'Added to watchlist successfully'
    })
  } catch (error) {
    console.error('Add to watchlist error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to add to watchlist' },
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
    const movieId = searchParams.get('movieId')  // This is TMDB ID
    const tvShowId = searchParams.get('tvShowId') // This is TMDB ID  
    const userId = session.user.id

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

    let dbMovieId = null
    let dbTvShowId = null

    // Convert TMDB IDs to database IDs
    if (movieId) {
      const movie = await prisma.movie.findUnique({
        where: { tmdbId: parseInt(movieId) }
      })
      if (movie) {
        dbMovieId = movie.id
        console.log('🗑️ DELETE: Found movie to remove - TMDB:', movieId, 'DB ID:', dbMovieId)
      } else {
        console.log('🗑️ DELETE: Movie not found for TMDB ID:', movieId)
        return NextResponse.json(
          { success: false, error: 'Movie not found' },
          { status: 404 }
        )
      }
    }

    if (tvShowId) {
      const tvShow = await prisma.tVShow.findUnique({
        where: { tmdbId: parseInt(tvShowId) }
      })
      if (tvShow) {
        dbTvShowId = tvShow.id
      } else {
        return NextResponse.json(
          { success: false, error: 'TV show not found' },
          { status: 404 }
        )
      }
    }

    // Get user's watchlist entry
    const watchlistEntry = await prisma.watchlistEntry.findUnique({
      where: { userId }
    })

    if (!watchlistEntry) {
      return NextResponse.json(
        { success: false, error: 'Watchlist not found' },
        { status: 404 }
      )
    }

    // Check if item exists in arrays
    const movieExists = dbMovieId && watchlistEntry.movieIds.includes(dbMovieId)
    const tvShowExists = dbTvShowId && watchlistEntry.tvShowIds.includes(dbTvShowId)

    if (!movieExists && !tvShowExists) {
      return NextResponse.json(
        { success: false, error: 'Item not found in watchlist' },
        { status: 404 }
      )
    }

    // Remove from appropriate array
    const updateData: any = {}
    
    if (dbMovieId && movieExists) {
      updateData.movieIds = watchlistEntry.movieIds.filter(id => id !== dbMovieId)
      console.log('🗑️ DELETE: Removing movie', dbMovieId)
    }
    
    if (dbTvShowId && tvShowExists) {
      updateData.tvShowIds = watchlistEntry.tvShowIds.filter(id => id !== dbTvShowId)
      console.log('🗑️ DELETE: Removing TV show', dbTvShowId)
    }

    // Update the watchlist entry
    const updatedEntry = await prisma.watchlistEntry.update({
      where: { userId },
      data: updateData
    })

    console.log('🗑️ DELETE: Updated watchlist entry:', {
      totalMovies: updatedEntry.movieIds.length,
      totalTvShows: updatedEntry.tvShowIds.length
    })

    return NextResponse.json({
      success: true,
      message: 'Removed from watchlist successfully'
    })
  } catch (error) {
    console.error('Remove from watchlist error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to remove from watchlist' },
      { status: 500 }
    )
  }
}