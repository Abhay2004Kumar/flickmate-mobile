import { saveVerdict, reviewChoice } from '@/lib/review-server'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/reviews/[id] - Get a specific review
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const review = await prisma.review.findUnique({
      where: { id },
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

    if (!review || review.hidden) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    return NextResponse.json(review)
  } catch (error) {
    console.error('Error fetching review:', error)
    return NextResponse.json({ error: 'Failed to fetch review' }, { status: 500 })
  }
}

// PUT /api/reviews/[id] - Update a review
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json().catch(() => null)
    const verdict = reviewChoice.safeParse(body?.verdict)
    if (!body || !verdict.success)
      return NextResponse.json({ error: 'Invalid review or verdict' }, { status: 400 })
    const { title, content, rating, isSpoiler } = body

    // Check if review exists and belongs to user
    const existingReview = await prisma.review.findUnique({
      where: { id },
      include: { movie: { select: { tmdbId: true } }, tvShow: { select: { tmdbId: true } } },
    })

    if (!existingReview || existingReview.hidden) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    if (existingReview.userId !== session.user.id) {
      return NextResponse.json({ error: 'You can only edit your own reviews' }, { status: 403 })
    }

    // Validation
    if (
      typeof content !== 'string' ||
      !content.trim() ||
      content.length > 8000 ||
      (title != null && (typeof title !== 'string' || title.length > 220)) ||
      (rating != null && !Number.isFinite(Number(rating)))
    ) {
      return NextResponse.json({ error: 'Review content is required' }, { status: 400 })
    }

    if (rating && (rating < 1 || rating > 10)) {
      return NextResponse.json({ error: 'Rating must be between 1 and 10' }, { status: 400 })
    }

    const key = existingReview.movie?.tmdbId
      ? 'movie:' + existingReview.movie.tmdbId
      : existingReview.tvShow?.tmdbId
        ? 'tv:' + existingReview.tvShow.tmdbId
        : null
    if (verdict.data && !key) return NextResponse.json({ error: 'Title not linked' }, { status: 400 })
    const updatedReview = await prisma.$transaction(async (tx) => {
      const result = await tx.review.update({
        where: { id },
        data: {
          title: title?.trim() || null,
          content: content.trim(),
          rating: rating === undefined ? undefined : rating ? parseFloat(rating) : null,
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

    return NextResponse.json(updatedReview)
  } catch (error) {
    console.error('Error updating review:', error)
    return NextResponse.json({ error: 'Failed to update review' }, { status: 500 })
  }
}

// DELETE /api/reviews/[id] - Delete a review
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { id } = await params

    // Check if review exists and belongs to user
    const existingReview = await prisma.review.findUnique({
      where: { id },
    })

    if (!existingReview) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    if (existingReview.userId !== session.user.id) {
      return NextResponse.json({ error: 'You can only delete your own reviews' }, { status: 403 })
    }

    await prisma.$transaction([
      prisma.comment.deleteMany({ where: { reviewId: id } }),
      prisma.like.deleteMany({ where: { reviewId: id } }),
      prisma.review.delete({ where: { id } }),
    ])

    return NextResponse.json({ message: 'Review deleted successfully' })
  } catch (error) {
    console.error('Error deleting review:', error)
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 })
  }
}
