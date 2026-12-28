import { saveVerdict, reviewChoice } from '@/lib/review-server'
import { titleRecord } from '@/lib/library'
import { visible } from '@/lib/access'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { updateUserActivity } from '@/lib/badge-utils'

// GET /api/reviews - Get all reviews (with pagination)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const movieId = searchParams.get('movieId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 10))
    const skip = (page - 1) * limit

    const whereClause = movieId ? { movieId, ...visible } : visible

    const [reviews, totalCount] = await Promise.all([
      prisma.review.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              image: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.review.count({
        where: whereClause,
      }),
    ])

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching reviews:', error)
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 })
  }
}

// POST /api/reviews - Create a new review
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const verdict = reviewChoice.safeParse(body?.verdict)
    if (!body || !verdict.success)
      return NextResponse.json({ error: 'Invalid review or verdict' }, { status: 400 })
    const { movieId: tmdbMovieId, tvShowId: tmdbTvShowId, title, content, rating, isSpoiler } = body

    // Validation
    if (
      typeof content !== 'string' ||
      !content.trim() ||
      content.length > 8000 ||
      (tmdbMovieId && tmdbTvShowId) ||
      !/^[1-9]\d{0,8}$/.test(String(tmdbMovieId || tmdbTvShowId))
    ) {
      return NextResponse.json({ error: 'Review content is required' }, { status: 400 })
    }

    if (!tmdbMovieId && !tmdbTvShowId) {
      return NextResponse.json({ error: 'Movie ID or TV Show ID is required' }, { status: 400 })
    }

    if (
      (title != null && (typeof title !== 'string' || title.length > 220)) ||
      (rating != null &&
        rating !== 0 &&
        (!Number.isFinite(Number(rating)) || Number(rating) < 1 || Number(rating) > 10))
    ) {
      return NextResponse.json({ error: 'Invalid review title or rating' }, { status: 400 })
    }

    const key = tmdbMovieId ? 'movie:' + tmdbMovieId : 'tv:' + tmdbTvShowId
    const record = await titleRecord(key)
    const dbMovieId = tmdbMovieId ? record.id : null,
      dbTvShowId = tmdbTvShowId ? record.id : null
    // Check if user already reviewed this movie/show
    const existingReview = await prisma.review.findFirst({
      where: {
        userId: session.user.id,
        ...(dbMovieId ? { movieId: dbMovieId } : { tvShowId: dbTvShowId }),
      },
    })

    if (existingReview) {
      return NextResponse.json({ error: 'You have already reviewed this title' }, { status: 400 })
    }

    const review = await prisma.$transaction(async (tx) => {
      const result = await tx.review.create({
        data: {
          userId: session.user.id,
          movieId: dbMovieId,
          tvShowId: dbTvShowId,
          title: title?.trim() || null,
          content: content.trim(),
          rating: rating ? parseFloat(rating) : null,
          isSpoiler: Boolean(isSpoiler),
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              image: true,
            },
          },
        },
      })
      if (verdict.data && key) await saveVerdict(tx, session.user.id, key, verdict.data)
      return result
    })

    // Update user activity and check for badges
    const activityResult = await updateUserActivity(session.user.id, {
      type: 'review',
      points: 50,
    })

    return NextResponse.json(
      {
        ...review,
        newBadges: activityResult.newBadges,
        pointsEarned: activityResult.points,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('Error creating review:', error)
    return NextResponse.json({ error: 'Failed to create review' }, { status: 500 })
  }
}
