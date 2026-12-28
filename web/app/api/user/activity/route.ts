import { authorVerdicts } from '@/lib/review-server'
import { NextResponse } from 'next/server'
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

    // Fetch recent activity from database
    const [recentReviews, recentRatings, recentWatchHistory] = await Promise.all([
      // Recent reviews
      prisma.review.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          movie: { select: { id: true, tmdbId: true, title: true, posterPath: true } },
          tvShow: { select: { id: true, tmdbId: true, name: true, posterPath: true } },
        },
      }),

      // Recent ratings
      prisma.rating.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          movie: { select: { id: true, tmdbId: true, title: true, posterPath: true } },
          tvShow: { select: { id: true, tmdbId: true, name: true, posterPath: true } },
        },
      }),

      // Recent watch history
      prisma.watchHistoryEntry.findMany({
        where: { userId },
        orderBy: { watchedAt: 'desc' },
        take: 10,
        include: {
          movie: { select: { id: true, tmdbId: true, title: true, posterPath: true } },
          tvShow: { select: { id: true, tmdbId: true, name: true, posterPath: true } },
        },
      }),
    ])

    // Combine and format activity data
    const activityData: Array<{
      id: string
      type: string
      title: string
      poster_path: string | null
      media_type: string
      timestamp: string
      verdict?: string
      rating?: number
    }> = []

    const keyForReview = (r: (typeof recentReviews)[number]) =>
      userId + ':' + (r.movie ? 'movie:' + r.movie.tmdbId : 'tv:' + r.tvShow?.tmdbId)
    const votes = await authorVerdicts(recentReviews.map(keyForReview))
    // Add reviews
    recentReviews.forEach((review) => {
      const content = review.movie || review.tvShow
      if (content) {
        activityData.push({
          id: `review_${review.id}`,
          type: 'reviewed',
          title: review.movie ? review.movie.title : review.tvShow!.name,
          poster_path: content.posterPath,
          media_type: review.movie ? 'movie' : 'tv',
          timestamp: review.createdAt.toISOString(),
          verdict: votes.get(keyForReview(review)),
          rating: review.rating || undefined,
        })
      }
    })

    // Add ratings
    recentRatings.forEach((rating) => {
      const content = rating.movie || rating.tvShow
      if (content) {
        activityData.push({
          id: `rating_${rating.id}`,
          type: 'rated',
          title: rating.movie ? rating.movie.title : rating.tvShow!.name,
          poster_path: content.posterPath,
          media_type: rating.movie ? 'movie' : 'tv',
          timestamp: rating.createdAt.toISOString(),
          rating: rating.value,
        })
      }
    })

    // Add watch history
    recentWatchHistory.forEach((watch) => {
      const content = watch.movie || watch.tvShow
      if (content) {
        activityData.push({
          id: `watched_${watch.id}`,
          type: 'watched',
          title: watch.movie ? watch.movie.title : watch.tvShow!.name,
          poster_path: content.posterPath,
          media_type: watch.movie ? 'movie' : 'tv',
          timestamp: watch.watchedAt.toISOString(),
        })
      }
    })

    // Sort by timestamp and take latest 15 items
    const sortedActivity = activityData
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 15)

    return NextResponse.json({
      success: true,
      data: sortedActivity,
    })
  } catch (error) {
    console.error('Activity fetch error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch activity' }, { status: 500 })
  }
}
