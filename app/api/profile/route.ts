import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID not available' }, { status: 400 })
    }

    // Fetch user from database with related data
    const [user, watchlistCount, favoritesCount, reviewsCount, verdictsCount, watchedEntry] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          include: {
            preferences: true,
          },
        }),
        prisma.watchlistEntry.findUnique({
          where: { userId: userId },
        }),
        prisma.favoriteEntry.findUnique({
          where: { userId: userId },
        }),
        prisma.review.count({
          where: { userId: userId },
        }),
        prisma.verdict.count({ where: { userId } }),
        prisma.watchedEntry.findUnique({
          where: { userId: userId },
        }),
      ])

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    // Get watched counts from the watched entry or watch history
    const [movieWatchedCount, tvWatchedCount] = await Promise.all([
      watchedEntry
        ? Promise.resolve(watchedEntry.movieIds.length)
        : prisma.watchHistoryEntry.count({
            where: { userId: userId, movieId: { not: null } },
          }),
      watchedEntry
        ? Promise.resolve(watchedEntry.tvShowIds.length)
        : prisma.watchHistoryEntry.count({
            where: { userId: userId, tvShowId: { not: null } },
          }),
    ])

    const profileData = {
      id: user.id,
      name: user.name || 'User',
      email: user.email,
      image: user.image || '',
      bio: user.bio || '',
      location: (user.preferences?.moodPreferences as { location?: string } | null)?.location || '',
      joinedAt: user.createdAt.toISOString(),
      stats: {
        moviesWatched: movieWatchedCount,
        showsWatched: tvWatchedCount,
        favoriteGenres: user.preferences?.favoriteGenres || [],
        watchlistCount: watchlistCount ? watchlistCount.movieIds.length + watchlistCount.tvShowIds.length : 0,
        reviewsCount,
        verdictsCount,
        favoritesCount: favoritesCount ? favoritesCount.movieIds.length + favoritesCount.tvShowIds.length : 0,
      },
      preferences: {
        favoriteGenres: user.preferences?.favoriteGenres || [],
        preferredLanguages: user.preferences?.preferredLanguages || ['English'],
        maturityRating: 'R', // Add to preferences if needed
      },
    }

    return NextResponse.json({
      success: true,
      data: profileData,
    })
  } catch (error) {
    console.error('Profile fetch error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch profile' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, bio, location } = body
    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID not available' }, { status: 400 })
    }

    if (
      (name !== undefined && (typeof name !== 'string' || name.length > 100)) ||
      (bio !== undefined && (typeof bio !== 'string' || bio.length > 2000)) ||
      (location !== undefined && (typeof location !== 'string' || location.length > 120))
    )
      return NextResponse.json({ success: false, error: 'Invalid profile' }, { status: 400 })
    const prefs = await prisma.userPreferences.findUnique({ where: { userId } })
    const moodPreferences = {
      ...((prefs?.moodPreferences as object) || {}),
      location: location ?? (prefs?.moodPreferences as { location?: string } | null)?.location ?? '',
    }
    // Update user profile in database
    const [updatedUser, watchlistCount, favoritesCount, reviewsCount, verdictsCount, watchedEntry] =
      await Promise.all([
        prisma.user.update({
          where: { id: userId },
          data: {
            ...(name && { name }),
            ...(bio !== undefined && { bio }),
            preferences: {
              upsert: {
                update: { moodPreferences },
                create: {
                  moodPreferences,
                  favoriteGenres: [],
                  dislikedGenres: [],
                  preferredLanguages: [],
                  contentTypes: [],
                },
              },
            },
          },
          include: {
            preferences: true,
          },
        }),
        prisma.watchlistEntry.findUnique({
          where: { userId: userId },
        }),
        prisma.favoriteEntry.findUnique({
          where: { userId: userId },
        }),
        prisma.review.count({
          where: { userId: userId },
        }),
        prisma.verdict.count({ where: { userId } }),
        prisma.watchedEntry.findUnique({
          where: { userId: userId },
        }),
      ])

    // Get watched counts from the watched entry or watch history
    const [movieWatchedCount, tvWatchedCount] = await Promise.all([
      watchedEntry
        ? Promise.resolve(watchedEntry.movieIds.length)
        : prisma.watchHistoryEntry.count({
            where: { userId: userId, movieId: { not: null } },
          }),
      watchedEntry
        ? Promise.resolve(watchedEntry.tvShowIds.length)
        : prisma.watchHistoryEntry.count({
            where: { userId: userId, tvShowId: { not: null } },
          }),
    ])

    const profileData = {
      id: updatedUser.id,
      name: updatedUser.name || 'User',
      email: updatedUser.email,
      image: updatedUser.image || '',
      bio: updatedUser.bio || '',
      location: moodPreferences.location,
      joinedAt: updatedUser.createdAt.toISOString(),
      stats: {
        moviesWatched: movieWatchedCount,
        showsWatched: tvWatchedCount,
        favoriteGenres: updatedUser.preferences?.favoriteGenres || [],
        watchlistCount: watchlistCount ? watchlistCount.movieIds.length + watchlistCount.tvShowIds.length : 0,
        reviewsCount,
        verdictsCount,
        favoritesCount: favoritesCount ? favoritesCount.movieIds.length + favoritesCount.tvShowIds.length : 0,
      },
      preferences: {
        favoriteGenres: updatedUser.preferences?.favoriteGenres || [],
        preferredLanguages: updatedUser.preferences?.preferredLanguages || ['English'],
        maturityRating: 'R',
      },
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      data: profileData,
    })
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json({ success: false, error: 'Failed to update profile' }, { status: 500 })
  }
}
