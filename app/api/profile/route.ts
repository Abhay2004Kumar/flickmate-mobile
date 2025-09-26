import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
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
    
    // Fetch user from database with related data
    const [user, watchlistCount, favoritesCount, reviewsCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          preferences: true
        }
      }),
      prisma.watchlistEntry.count({
        where: { userId: userId }
      }),
      prisma.favoriteEntry.count({
        where: { userId: userId }
      }),
      prisma.review.count({
        where: { userId: userId }
      })
    ])

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Get more detailed counts for movies vs TV shows
    const [movieWatchlistCount, tvWatchlistCount, movieFavoritesCount, tvFavoritesCount] = await Promise.all([
      prisma.watchlistEntry.count({
        where: { userId: userId, movieIds: { isEmpty: false } }
      }),
      prisma.watchlistEntry.count({
        where: { userId: userId, tvShowIds: { isEmpty: false } }
      }),
      prisma.favoriteEntry.count({
        where: { userId: userId, movieIds: { isEmpty: false } }
      }),
      prisma.favoriteEntry.count({
        where: { userId: userId, tvShowIds: { isEmpty: false } }
      })
    ])

    const profileData = {
      id: user.id,
      name: user.name || 'User',
      email: user.email,
      image: user.image || '',
      bio: user.bio || 'Love discovering new movies and TV shows!',
      location: '', // Add location field to User model if needed
      joinedAt: user.createdAt.toISOString(),
      stats: {
        moviesWatched: movieFavoritesCount, // Using favorites as watched approximation
        showsWatched: tvFavoritesCount,
        totalHours: (movieFavoritesCount * 120) + (tvFavoritesCount * 45 * 10), // Estimated
        favoriteGenres: user.preferences?.favoriteGenres || ['Action', 'Thriller', 'Comedy'],
        watchlistCount: watchlistCount,
        movieWatchlistCount: movieWatchlistCount,
        tvWatchlistCount: tvWatchlistCount,
        reviewsCount: reviewsCount,
        favoritesCount: favoritesCount
      },
      preferences: {
        favoriteGenres: user.preferences?.favoriteGenres || ['Action', 'Thriller', 'Comedy', 'Drama'],
        preferredLanguages: user.preferences?.preferredLanguages || ['English'],
        maturityRating: 'R' // Add to preferences if needed
      }
    }

    return NextResponse.json({
      success: true,
      data: profileData
    })
  } catch (error) {
    console.error('Profile fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch profile' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { name, bio, location } = body
    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID not available' },
        { status: 400 }
      )
    }

    // Update user profile in database
    const [updatedUser, watchlistCount, favoritesCount, reviewsCount] = await Promise.all([
      prisma.user.update({
        where: { id: userId },
        data: {
          ...(name && { name }),
          ...(bio !== undefined && { bio }),
          // Note: location field would need to be added to User model
        },
        include: {
          preferences: true
        }
      }),
      prisma.watchlistEntry.count({
        where: { userId: userId }
      }),
      prisma.favoriteEntry.count({
        where: { userId: userId }
      }),
      prisma.review.count({
        where: { userId: userId }
      })
    ])

    // Get more detailed counts for movies vs TV shows
    const [movieFavoritesCount, tvFavoritesCount] = await Promise.all([
      prisma.favoriteEntry.count({
        where: { userId: userId, movieIds: { isEmpty: false } }
      }),
      prisma.favoriteEntry.count({
        where: { userId: userId, tvShowIds: { isEmpty: false } }
      })
    ])

    const profileData = {
      id: updatedUser.id,
      name: updatedUser.name || 'User',
      email: updatedUser.email,
      image: updatedUser.image || '',
      bio: updatedUser.bio || '',
      location: location || '', // Would come from database if field existed
      joinedAt: updatedUser.createdAt.toISOString(),
      stats: {
        moviesWatched: movieFavoritesCount,
        showsWatched: tvFavoritesCount,
        totalHours: (movieFavoritesCount * 120) + (tvFavoritesCount * 45 * 10),
        favoriteGenres: updatedUser.preferences?.favoriteGenres || [],
        watchlistCount: watchlistCount,
        reviewsCount: reviewsCount,
        favoritesCount: favoritesCount
      },
      preferences: {
        favoriteGenres: updatedUser.preferences?.favoriteGenres || [],
        preferredLanguages: updatedUser.preferences?.preferredLanguages || ['English'],
        maturityRating: 'R'
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      data: profileData
    })
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update profile' },
      { status: 500 }
    )
  }
}