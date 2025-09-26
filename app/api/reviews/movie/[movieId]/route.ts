import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/reviews/movie/[movieId] - Get reviews and stats for a specific movie
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ movieId: string }> }
) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    const { movieId: tmdbMovieId } = await params;

    // First, find the database movie ID from TMDB ID
    const movie = await prisma.movie.findFirst({
      where: { tmdbId: parseInt(tmdbMovieId) }
    });

    if (!movie) {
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

    const movieId = movie.id;

    // Get reviews with pagination
    const [reviews, totalCount, stats] = await Promise.all([
      prisma.review.findMany({
        where: { movieId },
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
        where: { movieId },
      }),
      prisma.review.aggregate({
        where: { 
          movieId,
          rating: {
            not: null,
          },
        },
        _avg: {
          rating: true,
        },
        _count: {
          rating: true,
        },
      }),
    ]);

    // Get rating distribution (simplified approach for MongoDB)
    const allRatings = await prisma.review.findMany({
      where: { 
        movieId,
        rating: {
          not: null,
        },
      },
      select: {
        rating: true,
      },
    });

    // Calculate rating distribution manually
    const ratingDistribution = Array.from({ length: 10 }, (_, i) => ({
      rating: i + 1,
      count: 0,
    }));

    allRatings.forEach((review) => {
      if (review.rating) {
        const ratingIndex = Math.ceil(review.rating) - 1;
        if (ratingIndex >= 0 && ratingIndex < 10) {
          ratingDistribution[ratingIndex].count++;
        }
      }
    });

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
      stats: {
        averageRating: stats._avg.rating ? parseFloat(stats._avg.rating.toFixed(1)) : null,
        totalRatings: stats._count.rating || 0,
        totalReviews: totalCount,
        ratingDistribution: ratingDistribution || [],
      },
    });
  } catch (error) {
    console.error('Error fetching movie reviews:', error);
    return NextResponse.json(
      { error: 'Failed to fetch movie reviews' },
      { status: 500 }
    );
  }
}