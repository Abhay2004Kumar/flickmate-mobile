import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { tmdbMovies, tmdbTV } from '@/lib/tmdb'
import { TVStatus } from '@prisma/client'

// Interfaces for TMDB data
interface TMDBTVDetails {
  id: number
  name: string
  original_name: string
  overview: string
  first_air_date: string
  last_air_date: string | null
  number_of_episodes: number | null
  number_of_seasons: number | null
  status: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  vote_count: number
  popularity: number
  genre_ids?: number[]
  genres?: Array<{ id: number; name: string }>
  origin_country: string[]
  spoken_languages?: Array<{ iso_639_1: string; name: string; english_name: string }>
  external_ids?: {
    imdb_id: string | null;
    freebase_mid: string | null;
    freebase_id: string | null;
    tvdb_id: number | null;
    tvrage_id: number | null;
    wikidata_id: string | null;
    facebook_id: string | null;
    instagram_id: string | null;
    twitter_id: string | null;
  };
  tagline?: string;
}

// Status mapping type
type StatusMap = {
  [key: string]: string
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
    const { movieId, tvShowId } = body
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
        try {
          const tmdbMovie = await tmdbMovies.getDetails(parseInt(movieId.toString()))
          
          // Map TMDB status to ContentStatus enum
          const mapStatus = (tmdbStatus: string) => {
            const statusMap: StatusMap = {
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
              ...(tmdbMovie.imdb_id && { imdbId: tmdbMovie.imdb_id }), // Only include imdbId if it exists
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
              languages: tmdbMovie.spoken_languages?.map((l: { iso_639_1: string }) => l.iso_639_1) || [],
              countries: tmdbMovie.production_countries?.map((c: { iso_3166_1: string }) => c.iso_3166_1) || [],
              averageRating: tmdbMovie.vote_average || 0,
              totalRatings: tmdbMovie.vote_count || 0,
              popularity: tmdbMovie.popularity || 0
            }
          })
          console.log('✅ Created new movie:', movie.title, 'DB ID:', movie.id, 'TMDB ID:', movie.tmdbId)
        } catch (createError) {
          if ((createError as { code?: string }).code === 'P2002') {
            // Unique constraint violation, try to find existing movie
            console.log('🔄 Unique constraint violation, looking for existing movie...')
            const existingMovie = await prisma.movie.findFirst({
              where: {
                OR: [
                  { tmdbId: parseInt(movieId.toString()) }
                ]
              }
            })
            
            if (existingMovie) {
              movie = existingMovie
              console.log('✅ Found existing movie:', movie.title, 'DB ID:', movie.id)
            } else {
              console.error('Failed to resolve movie conflict:', createError)
              return NextResponse.json(
                { success: false, error: 'Failed to create movie due to data conflict' },
                { status: 500 }
              )
            }
          } else {
            console.error('Failed to fetch from TMDB:', createError)
            return NextResponse.json(
              { success: false, error: 'Failed to fetch movie details' },
              { status: 400 }
            )
          }
        }
      } else {
        console.log('✅ Found existing movie:', movie.title, 'DB ID:', movie.id, 'TMDB ID:', movie.tmdbId)
      }
      
      dbMovieId = movie.id  // Use database ID, not TMDB ID
    }

    // Handle TV shows - find or create in database
    if (tvShowId) {
      // TV Status mapping function for use throughout TV show handling
      const mapTvStatus = (tmdbStatus: string): TVStatus => {
        const statusMap: { [key: string]: TVStatus } = {
          'Returning Series': TVStatus.RETURNING_SERIES,
          'In Production': TVStatus.IN_PRODUCTION, 
          'Planned': TVStatus.PLANNED,
          'Ended': TVStatus.ENDED,
          'Canceled': TVStatus.CANCELED,
          'Cancelled': TVStatus.CANCELED,
          'Pilot': TVStatus.PILOT
        }
        return statusMap[tmdbStatus] || TVStatus.PLANNED
      }

      // Check if TV show already exists in database by TMDB ID
      console.log('🔍 Checking for existing TV show with TMDB ID:', parseInt(tvShowId))
      let tvShow = await prisma.tVShow.findFirst({
        where: { tmdbId: parseInt(tvShowId) }
      })
      
      console.log('🔍 TV show query result:', tvShow ? `Found: ${tvShow.name} (DB ID: ${tvShow.id})` : 'Not found')

      if (!tvShow) {
        // Fetch TV show details from TMDB and create in database
        console.log('🔍 TV show not found in DB, fetching from TMDB:', tvShowId)
        let tmdbTvShow: TMDBTVDetails | null = null
        try {
          // Use the robust TMDB TV API with retry logic and proper error handling
          tmdbTvShow = await tmdbTV.getDetails(parseInt(tvShowId), ['external_ids'])
          
          if (tmdbTvShow) {
            console.log('📝 Creating TV show with data:', {
              tmdbId: tmdbTvShow.id,
              name: tmdbTvShow.name,
              imdbId: tmdbTvShow.external_ids?.imdb_id || 'none',
              hasImdbId: !!tmdbTvShow.external_ids?.imdb_id
            })
            
            // Double-check if TV show exists before creating
            console.log('🔍 Double-checking if TV show exists before creation...')
            const preCreateCheck = await prisma.tVShow.findFirst({
              where: { tmdbId: tmdbTvShow.id }
            })
            
            if (preCreateCheck) {
              console.log('✅ Found TV show in pre-create check:', preCreateCheck.name, 'DB ID:', preCreateCheck.id)
              tvShow = preCreateCheck
            } else {
              console.log('📝 Proceeding with TV show creation')
              tvShow = await prisma.tVShow.create({
                data: {
                  tmdbId: tmdbTvShow.id,
                  ...(tmdbTvShow.external_ids?.imdb_id && { imdbId: tmdbTvShow.external_ids.imdb_id }), // Only include imdbId if it exists
                  name: tmdbTvShow.name,
                originalName: tmdbTvShow.original_name,
                overview: tmdbTvShow.overview || '',
                tagline: tmdbTvShow.tagline || '',
                firstAirDate: tmdbTvShow.first_air_date ? new Date(tmdbTvShow.first_air_date) : null,
                lastAirDate: tmdbTvShow.last_air_date ? new Date(tmdbTvShow.last_air_date) : null,
                numberOfSeasons: tmdbTvShow.number_of_seasons || 0,
                numberOfEpisodes: tmdbTvShow.number_of_episodes || 0,
              status: mapTvStatus(tmdbTvShow.status || 'Planned'),
              posterPath: tmdbTvShow.poster_path,
              backdropPath: tmdbTvShow.backdrop_path,
              genreIds: [], // TODO: Map TMDB genre IDs to Genre ObjectIds
              languages: tmdbTvShow.spoken_languages?.map((l: { iso_639_1: string }) => l.iso_639_1) || [],
              countries: tmdbTvShow.origin_country || [],
              averageRating: tmdbTvShow.vote_average || 0,
              totalRatings: tmdbTvShow.vote_count || 0,
              popularity: tmdbTvShow.popularity || 0
            }
          })
          console.log('✅ Created new TV show:', tvShow.name, 'DB ID:', tvShow.id, 'TMDB ID:', tvShow.tmdbId)
            }
          }
        } catch (createError: unknown) {
          const prismaError = createError as { code?: string }
          if (prismaError.code === 'P2002' && tmdbTvShow) {
            // Unique constraint violation, try to find existing TV show
            console.log('🔄 Unique constraint violation, looking for existing TV show...')
            console.log('🔍 Searching for TV show with TMDB ID:', tmdbTvShow.id)
            console.log('🔍 Searching for TV show with IMDB ID:', tmdbTvShow.external_ids?.imdb_id || 'none')
            
            const existingTvShow = await prisma.tVShow.findFirst({
              where: {
                OR: [
                  { tmdbId: tmdbTvShow.id },
                  ...(tmdbTvShow.external_ids?.imdb_id ? [{ imdbId: tmdbTvShow.external_ids.imdb_id }] : [])
                ]
              }
            })
            
            console.log('🔍 Recovery query result:', existingTvShow ? `Found: ${existingTvShow.name} (DB ID: ${existingTvShow.id}, TMDB: ${existingTvShow.tmdbId}, IMDB: ${existingTvShow.imdbId})` : 'Not found')
            
            if (existingTvShow) {
              tvShow = existingTvShow
              console.log('✅ Using existing TV show:', tvShow.name, 'DB ID:', tvShow.id)
            } else {
              // If we still can't find it, the issue might be with imdbId null constraint
              // Let's try to find any TV show that might have a null imdbId
              console.log('🔍 Checking for TV shows with null/missing imdbId that might be causing conflict...')
              const tvShowsWithNullImdb = await prisma.tVShow.findMany({
                where: {
                  OR: [
                    { imdbId: null },
                    { imdbId: { equals: null } }
                  ]
                },
                take: 5 // Just get a few to see what's there
              })
              
              console.log('🔍 Found', tvShowsWithNullImdb.length, 'TV shows with null imdbId')
              tvShowsWithNullImdb.forEach(show => {
                console.log(`  - ${show.name} (TMDB: ${show.tmdbId}, IMDB: ${show.imdbId})`)
              })
              
              // Try to find one with our TMDB ID
              const matchingShow = tmdbTvShow ? tvShowsWithNullImdb.find(show => tmdbTvShow && show.tmdbId === tmdbTvShow.id) : undefined
              if (matchingShow) {
                tvShow = matchingShow
                console.log('✅ Found matching TV show with null imdbId:', tvShow.name, 'DB ID:', tvShow.id)
              } else {
                // As a last resort, let's try creating with a unique imdbId to avoid conflicts
                console.log('🔄 Trying to create with explicit null imdbId...')
                try {
                  tvShow = await prisma.tVShow.create({
                    data: {
                      tmdbId: tmdbTvShow.id,
                      imdbId: null, // Explicit null
                      name: tmdbTvShow.name,
                      originalName: tmdbTvShow.original_name,
                      overview: tmdbTvShow.overview || '',
                      tagline: tmdbTvShow.tagline || '',
                      firstAirDate: tmdbTvShow.first_air_date ? new Date(tmdbTvShow.first_air_date) : null,
                      lastAirDate: tmdbTvShow.last_air_date ? new Date(tmdbTvShow.last_air_date) : null,
                      numberOfSeasons: tmdbTvShow.number_of_seasons || 0,
                      numberOfEpisodes: tmdbTvShow.number_of_episodes || 0,
                      status: mapTvStatus(tmdbTvShow.status || 'Planned'),
                      posterPath: tmdbTvShow.poster_path,
                      backdropPath: tmdbTvShow.backdrop_path,
                      genreIds: [],
                      languages: tmdbTvShow.spoken_languages?.map((l: { iso_639_1: string }) => l.iso_639_1) || [],
                      countries: tmdbTvShow.origin_country || [],
                      averageRating: tmdbTvShow.vote_average || 0,
                      totalRatings: tmdbTvShow.vote_count || 0,
                      popularity: tmdbTvShow.popularity || 0
                    }
                  })
                  console.log('✅ Successfully created TV show with explicit null imdbId')
                } catch (secondError) {
                  console.error('❌ Still failed to create TV show:', secondError)
                  console.error('❌ Original error:', createError)
                  return NextResponse.json(
                    { success: false, error: 'Failed to create TV show due to persistent data conflict' },
                    { status: 500 }
                  )
                }
              }
            }
          } else {
            console.error('Failed to fetch TV show from TMDB:', createError)
            return NextResponse.json(
              { success: false, error: 'Failed to fetch TV show details' },
              { status: 400 }
            )
          }
        }
      } else {
        console.log('✅ Found existing TV show:', tvShow?.name, 'DB ID:', tvShow?.id, 'TMDB ID:', tvShow?.tmdbId)
      }
      
      if (tvShow) {
        dbTvShowId = tvShow.id  // Use database ID, not TMDB ID
      }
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
    const updateData: {
      movieIds?: { push: string }
      tvShowIds?: { push: string }
    } = {}
    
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
      const movie = await prisma.movie.findFirst({
        where: { tmdbId: parseInt(movieId) }
      })
      if (movie) {
        dbMovieId = movie.id
        console.log('🗑️ DELETE: Found movie to remove - TMDB:', movieId, 'DB ID:', dbMovieId)
      } else {
        console.log('🗑️ DELETE: Movie not found in database for TMDB ID:', movieId)
        // Don't return error here - the user might have it in watchlist but the movie was deleted from DB
        // We'll check the watchlist anyway and remove if it exists
      }
    }

    if (tvShowId) {
      const tvShow = await prisma.tVShow.findFirst({
        where: { tmdbId: parseInt(tvShowId) }
      })
      if (tvShow) {
        dbTvShowId = tvShow.id
        console.log('🗑️ DELETE: Found TV show to remove - TMDB:', tvShowId, 'DB ID:', dbTvShowId)
      } else {
        console.log('🗑️ DELETE: TV show not found in database for TMDB ID:', tvShowId)
        // Don't return error here - the user might have it in watchlist but the show was deleted from DB
        // We'll check the watchlist anyway and remove if it exists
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

    // Special case: if movie wasn't found in database, try to remove by searching all entries
    // This handles cases where a movie was deleted from DB but still exists in user's watchlist
    let movieFoundInWatchlist = false
    if (movieId && !dbMovieId && watchlistEntry.movieIds.length > 0) {
      // Try to find any movie in database that matches watchlist entries and has the TMDB ID
      const watchlistMovies = await prisma.movie.findMany({
        where: { 
          id: { in: watchlistEntry.movieIds },
          tmdbId: parseInt(movieId)
        }
      })
      
      if (watchlistMovies.length > 0) {
        dbMovieId = watchlistMovies[0].id
        movieFoundInWatchlist = true
        console.log('🗑️ DELETE: Found movie in watchlist by cross-reference - DB ID:', dbMovieId)
      }
    }

    // Special case: if TV show wasn't found in database, try to remove by searching all entries
    // This handles cases where a TV show was deleted from DB but still exists in user's watchlist
    let tvShowFoundInWatchlist = false
    if (tvShowId && !dbTvShowId && watchlistEntry.tvShowIds.length > 0) {
      // Try to find any TV show in database that matches watchlist entries and has the TMDB ID
      const watchlistTvShows = await prisma.tVShow.findMany({
        where: { 
          id: { in: watchlistEntry.tvShowIds },
          tmdbId: parseInt(tvShowId)
        }
      })
      
      if (watchlistTvShows.length > 0) {
        dbTvShowId = watchlistTvShows[0].id
        tvShowFoundInWatchlist = true
        console.log('🗑️ DELETE: Found TV show in watchlist by cross-reference - DB ID:', dbTvShowId)
      }
    }

    const finalMovieExists = (dbMovieId && watchlistEntry.movieIds.includes(dbMovieId)) || movieFoundInWatchlist
    const finalTvShowExists = (dbTvShowId && watchlistEntry.tvShowIds.includes(dbTvShowId)) || tvShowFoundInWatchlist

    if (!finalMovieExists && !finalTvShowExists) {
      console.log('🗑️ DELETE: Item not found in watchlist - finalMovieExists:', finalMovieExists, 'finalTvShowExists:', finalTvShowExists)
      return NextResponse.json(
        { success: false, error: 'Item not found in watchlist' },
        { status: 404 }
      )
    }

    // Remove from appropriate array
    const updateData: {
      movieIds?: string[]
      tvShowIds?: string[]
    } = {}
    
    if (dbMovieId && finalMovieExists) {
      updateData.movieIds = watchlistEntry.movieIds.filter(id => id !== dbMovieId)
      console.log('🗑️ DELETE: Removing movie', dbMovieId)
    }
    
    if (dbTvShowId && finalTvShowExists) {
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