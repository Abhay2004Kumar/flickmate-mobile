import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/reviews/tv/[tvId] - Get reviews and stats for a specific TV show
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tvId: string }> }
) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    const { tvId: tmdbTvId } = await params;

    // First, find the database TV show ID from TMDB ID
    const tvShow = await prisma.tVShow.findFirst({
      where: { tmdbId: parseInt(tmdbTvId) }
    });

    if (!tvShow) {
      return NextResponse.json({
        reviews: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
        stats: {
          averageRating: null,
          totalRatings: 0,
          totalReviews: 0,
          ratingDistribution: [],
        },
      });
    }

    const tvShowId = tvShow.id;

    // Get reviews with pagination
    const [reviews, totalCount, stats] = await Promise.all([
      prisma.review.findMany({
        where: { tvShowId },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),

      // Get total count for pagination
      prisma.review.count({
        where: { tvShowId },
      }),

      // Get rating statistics
      prisma.review.aggregate({
        where: { tvShowId },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    // Calculate rating distribution
    const ratingDistribution = await prisma.review.groupBy({
      by: ['rating'],
      where: { tvShowId },
      _count: { rating: true },
      orderBy: { rating: 'asc' },
    });

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages,
      },
      stats: {
        averageRating: stats._avg.rating,
        totalRatings: stats._count.rating,
        totalReviews: totalCount,
        ratingDistribution: ratingDistribution.map(item => ({
          rating: item.rating,
          count: item._count.rating,
        })),
      },
    });

  } catch (error) {
    console.error('Failed to fetch TV show reviews:', error);
    return NextResponse.json(
      { error: 'Failed to fetch TV show reviews' },
      { status: 500 }
    );
  }
}