import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { updateUserActivity } from '@/lib/badge-utils';

// GET /api/reviews - Get all reviews (with pagination)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const movieId = searchParams.get('movieId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    const whereClause = movieId ? { movieId } : {};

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
    ]);

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

// POST /api/reviews - Create a new review
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { movieId: tmdbMovieId, tvShowId: tmdbTvShowId, title, content, rating, isSpoiler } = body;

    // Validation
    if (!content?.trim()) {
      return NextResponse.json(
        { error: 'Review content is required' },
        { status: 400 }
      );
    }

    if (!tmdbMovieId && !tmdbTvShowId) {
      return NextResponse.json(
        { error: 'Movie ID or TV Show ID is required' },
        { status: 400 }
      );
    }

    // Convert TMDB IDs to database IDs
    let dbMovieId = null;
    let dbTvShowId = null;

    if (tmdbMovieId) {
      let movie = await prisma.movie.findFirst({
        where: { tmdbId: parseInt(tmdbMovieId) }
      });
      
      // If movie doesn't exist in database, fetch from TMDB and create it
      if (!movie) {
        try {
          const { tmdbMovies } = await import('@/lib/tmdb')
          const movieDetails = await tmdbMovies.getDetails(parseInt(tmdbMovieId))
          
          // Create movie in database
          movie = await prisma.movie.create({
            data: {
              tmdbId: parseInt(tmdbMovieId),
              title: movieDetails.title || 'Unknown Title',
              overview: movieDetails.overview || '',
              posterPath: movieDetails.poster_path || null,
              backdropPath: movieDetails.backdrop_path || null,
              releaseDate: movieDetails.release_date ? new Date(movieDetails.release_date) : null,
              runtime: movieDetails.runtime || null,
              averageRating: movieDetails.vote_average || 0,
              totalRatings: movieDetails.vote_count || 0,
              imdbId: movieDetails.imdb_id || null,
            }
          })
        } catch (tmdbError) {
          console.error('Failed to create movie from TMDB:', tmdbError)
          return NextResponse.json(
            { error: 'Movie not found in TMDB' },
            { status: 404 }
          )
        }
      }
      
      dbMovieId = movie.id;
    }

    if (tmdbTvShowId) {
      let tvShow = await prisma.tVShow.findFirst({
        where: { tmdbId: parseInt(tmdbTvShowId) }
      });
      
      // If TV show doesn't exist in database, fetch from TMDB and create it
      if (!tvShow) {
        try {
          const { tmdbTV } = await import('@/lib/tmdb')
          const tvDetails = await tmdbTV.getDetails(parseInt(tmdbTvShowId))
          
          // Create TV show in database
          tvShow = await prisma.tVShow.create({
            data: {
              tmdbId: parseInt(tmdbTvShowId),
              name: tvDetails.name || 'Unknown TV Show',
              overview: tvDetails.overview || '',
              posterPath: tvDetails.poster_path || null,
              backdropPath: tvDetails.backdrop_path || null,
              firstAirDate: tvDetails.first_air_date ? new Date(tvDetails.first_air_date) : null,
              averageRating: tvDetails.vote_average || 0,
              totalRatings: tvDetails.vote_count || 0,
              numberOfSeasons: tvDetails.number_of_seasons || 0,
              numberOfEpisodes: tvDetails.number_of_episodes || 0,
            }
          })
        } catch (tmdbError) {
          console.error('Failed to create TV show from TMDB:', tmdbError)
          return NextResponse.json(
            { error: 'TV Show not found in TMDB' },
            { status: 404 }
          )
        }
      }
      
      dbTvShowId = tvShow.id;
    }

    if (rating && (rating < 1 || rating > 10)) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 10' },
        { status: 400 }
      );
    }

    // Check if user already reviewed this movie/show
    const existingReview = await prisma.review.findFirst({
      where: {
        userId: session.user.id,
        ...(dbMovieId ? { movieId: dbMovieId } : { tvShowId: dbTvShowId }),
      },
    });

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already reviewed this title' },
        { status: 400 }
      );
    }

    const review = await prisma.review.create({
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
    });

    // Update user activity and check for badges
    const activityResult = await updateUserActivity(session.user.id, {
      type: 'review',
      points: 50
    });

    return NextResponse.json({
      ...review,
      newBadges: activityResult.newBadges,
      pointsEarned: activityResult.points
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json(
      { error: 'Failed to create review' },
      { status: 500 }
    );
  }
}