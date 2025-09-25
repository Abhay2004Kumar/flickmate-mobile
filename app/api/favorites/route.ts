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

    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID not available' },
        { status: 400 }
      )
    }

    // Fetch favorite entries from database
    const favoriteEntries = await prisma.favoriteEntry.findMany({
      where: { userId },
      include: {
        movie: true,
        tvShow: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Transform database entries to match expected format
    const favoritesData = favoriteEntries.map(entry => {
      if (entry.movie) {
        return {
          id: entry.movie.tmdbId || 0,
          title: entry.movie.title,
          poster_path: entry.movie.posterPath,
          backdrop_path: entry.movie.backdropPath,
          overview: entry.movie.overview || '',
          media_type: 'movie',
          release_date: entry.movie.releaseDate?.toISOString().split('T')[0] || '',
          vote_average: 7.5, // Default rating since voteAverage field doesn't exist in schema
          genre_ids: entry.movie.genreIds || [],
          runtime: entry.movie.runtime,
          status: entry.movie.status,
          addedAt: entry.createdAt.toISOString(),
          databaseId: entry.id
        }
      } else if (entry.tvShow) {
        return {
          id: entry.tvShow.tmdbId || 0,
          title: entry.tvShow.name,
          name: entry.tvShow.name,
          poster_path: entry.tvShow.posterPath,
          backdrop_path: entry.tvShow.backdropPath,
          overview: entry.tvShow.overview || '',
          media_type: 'tv',
          first_air_date: entry.tvShow.firstAirDate?.toISOString().split('T')[0] || '',
          vote_average: 7.5, // Default rating since voteAverage field doesn't exist in schema
          genre_ids: entry.tvShow.genreIds || [],
          number_of_seasons: entry.tvShow.numberOfSeasons,
          number_of_episodes: entry.tvShow.numberOfEpisodes,
          status: entry.tvShow.status,
          addedAt: entry.createdAt.toISOString(),
          databaseId: entry.id
        }
      }
      return null
    }).filter(Boolean)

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
    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID not available' },
        { status: 400 }
      )
    }

    if (!movieId && !tvShowId) {
      return NextResponse.json(
        { success: false, error: 'Either movieId or tvShowId is required' },
        { status: 400 }
      )
    }

    // Check if item already exists in favorites
    const existingEntry = await prisma.favoriteEntry.findFirst({
      where: {
        userId,
        ...(movieId && { movieId }),
        ...(tvShowId && { tvShowId })
      }
    })

    if (existingEntry) {
      return NextResponse.json(
        { success: false, error: 'Item already in favorites', alreadyExists: true },
        { status: 409 }
      )
    }

    // Add to favorites
    const newEntry = await prisma.favoriteEntry.create({
      data: {
        userId,
        ...(movieId && { movieId }),
        ...(tvShowId && { tvShowId })
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Added to favorites successfully',
      data: {
        id: newEntry.id,
        addedAt: newEntry.createdAt.toISOString()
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
    const movieId = searchParams.get('movieId')
    const tvShowId = searchParams.get('tvShowId')
    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID not available' },
        { status: 400 }
      )
    }

    if (!movieId && !tvShowId) {
      return NextResponse.json(
        { success: false, error: 'Either movieId or tvShowId is required' },
        { status: 400 }
      )
    }

    // Remove from favorites
    const deleteResult = await prisma.favoriteEntry.deleteMany({
      where: {
        userId,
        ...(movieId && { movieId }),
        ...(tvShowId && { tvShowId })
      }
    })

    if (deleteResult.count === 0) {
      return NextResponse.json(
        { success: false, error: 'Item not found in favorites' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Removed from favorites successfully',
      data: {
        removedCount: deleteResult.count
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