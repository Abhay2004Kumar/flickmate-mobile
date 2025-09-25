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

    // Fetch watchlist entries from database
    const watchlistEntries = await prisma.watchlistEntry.findMany({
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
    const watchlistData = watchlistEntries.map(entry => {
      if (entry.movie) {
        return {
          id: entry.movie.tmdbId || 0,
          title: entry.movie.title,
          poster_path: entry.movie.posterPath,
          backdrop_path: entry.movie.backdropPath,
          overview: entry.movie.overview || '',
          media_type: 'movie',
          release_date: entry.movie.releaseDate || '',
          vote_average: entry.movie.averageRating || 0,
          genre_ids: entry.movie.genreIds || [],
          addedAt: entry.createdAt.toISOString(),
          priority: 'medium',
          watched: false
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
          first_air_date: entry.tvShow.firstAirDate || '',
          vote_average: entry.tvShow.averageRating || 0,
          genre_ids: entry.tvShow.genreIds || [],
          addedAt: entry.createdAt.toISOString(),
          priority: 'medium',
          watched: false
        }
      }
      return null
    }).filter(Boolean)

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

    // Check if item already exists in watchlist
    const existingEntry = await prisma.watchlistEntry.findFirst({
      where: {
        userId,
        ...(movieId && { movieId }),
        ...(tvShowId && { tvShowId })
      }
    })

    if (existingEntry) {
      return NextResponse.json(
        { success: false, error: 'Item already in watchlist' },
        { status: 400 }
      )
    }

    // Add to watchlist
    await prisma.watchlistEntry.create({
      data: {
        userId,
        ...(movieId && { movieId }),
        ...(tvShowId && { tvShowId })
      }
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
    const movieId = searchParams.get('movieId')
    const tvShowId = searchParams.get('tvShowId')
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

    // Remove from watchlist
    await prisma.watchlistEntry.deleteMany({
      where: {
        userId,
        ...(movieId && { movieId }),
        ...(tvShowId && { tvShowId })
      }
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