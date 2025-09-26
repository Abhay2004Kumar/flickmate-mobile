import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST /api/reviews/[id]/likes - Like a review
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' }, 
        { status: 401 }
      );
    }

    const { id: reviewId } = await params;
    const userId = session.user.id;

    // Check if review exists
    const review = await prisma.review.findUnique({
      where: { id: reviewId }
    });

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' }, 
        { status: 404 }
      );
    }

    // Check if user is trying to like their own review
    if (review.userId === userId) {
      return NextResponse.json(
        { error: 'Cannot like your own review' }, 
        { status: 400 }
      );
    }

    // Check if user has already liked this review
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_reviewId: {
          userId,
          reviewId
        }
      }
    });

    if (existingLike) {
      return NextResponse.json(
        { error: 'Review already liked' }, 
        { status: 400 }
      );
    }

    // Create the like and update the review's like count
    await prisma.$transaction([
      prisma.like.create({
        data: {
          userId,
          reviewId
        }
      }),
      prisma.review.update({
        where: { id: reviewId },
        data: {
          likesCount: {
            increment: 1
          }
        }
      })
    ]);

    return NextResponse.json({ 
      success: true, 
      message: 'Review liked successfully' 
    });

  } catch (error) {
    console.error('Error liking review:', error);
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/reviews/[id]/likes - Unlike a review
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' }, 
        { status: 401 }
      );
    }

    const { id: reviewId } = await params;
    const userId = session.user.id;

    // Check if the like exists
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_reviewId: {
          userId,
          reviewId
        }
      }
    });

    if (!existingLike) {
      return NextResponse.json(
        { error: 'Like not found' }, 
        { status: 404 }
      );
    }

    // Remove the like and update the review's like count
    await prisma.$transaction([
      prisma.like.delete({
        where: {
          userId_reviewId: {
            userId,
            reviewId
          }
        }
      }),
      prisma.review.update({
        where: { id: reviewId },
        data: {
          likesCount: {
            decrement: 1
          }
        }
      })
    ]);

    return NextResponse.json({ 
      success: true, 
      message: 'Review unliked successfully' 
    });

  } catch (error) {
    console.error('Error unliking review:', error);
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}

// GET /api/reviews/[id]/likes - Get like status for authenticated user
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id: reviewId } = await params;

    if (!session?.user?.id) {
      return NextResponse.json({
        isLiked: false,
        likesCount: 0
      });
    }

    const userId = session.user.id;

    // Get review with like count
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      select: {
        likesCount: true
      }
    });

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' }, 
        { status: 404 }
      );
    }

    // Check if current user has liked this review
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_reviewId: {
          userId,
          reviewId
        }
      }
    });

    return NextResponse.json({
      isLiked: !!existingLike,
      likesCount: review.likesCount
    });

  } catch (error) {
    console.error('Error fetching like status:', error);
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}