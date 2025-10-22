"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ReviewForm } from './review-form';
import { ReviewList } from './review-list';
import { ReviewStats } from './review-stats';
import { MessageSquare, Plus, LogIn } from 'lucide-react';
import { useSession, signIn } from 'next-auth/react';
import { toast } from 'sonner';
import Link from 'next/link';

interface ReviewData {
  reviews: Array<{
    id: string;
    title?: string;
    content: string;
    rating?: number;
    isSpoiler: boolean;
    createdAt: string;
    updatedAt: string;
    likesCount: number;
    commentsCount: number;
    user: {
      id: string;
      username?: string;
      name?: string;
      image?: string;
    };
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  stats: {
    averageRating: number | null;
    totalRatings: number;
    totalReviews: number;
    ratingDistribution: { rating: number; count: number }[];
  };
}

interface Review {
  id: string;
  title?: string;
  content: string;
  rating?: number;
  isSpoiler: boolean;
  createdAt: string;
  updatedAt: string;
  likesCount: number;
  commentsCount: number;
  user: {
    id: string;
    username?: string;
    name?: string;
    image?: string;
  };
}

interface ReviewsProps {
  movieId?: string;
  tvShowId?: string;
  contentType: 'movie' | 'tv';
  contentTitle: string;
}

export function Reviews({ movieId, tvShowId, contentType }: ReviewsProps) {
  const { data: session, status } = useSession();
  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchReviews = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const contentId = contentType === 'movie' ? movieId : tvShowId;
      const response = await fetch(`/api/reviews/${contentType}/${contentId}?page=${page}&limit=10`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch reviews');
      }

      const data = await response.json();
      setReviewData(data);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [movieId, tvShowId, contentType]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleSubmitReview = () => {
    setShowForm(false);
    setEditingReview(null);
    fetchReviews(1); // Refresh reviews and go to first page
  };

  const handleEditReview = (review: Review) => {
    setEditingReview(review);
    setShowForm(true);
  };

  const handleDeleteReview = (reviewId: string) => {
    if (reviewData) {
      setReviewData({
        ...reviewData,
        reviews: reviewData.reviews.filter(r => r.id !== reviewId),
        stats: {
          ...reviewData.stats,
          totalReviews: reviewData.stats.totalReviews - 1,
        },
      });
    }
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingReview(null);
  };

  const loadMoreReviews = () => {
    if (reviewData && currentPage < reviewData.pagination.totalPages) {
      fetchReviews(currentPage + 1);
    }
  };

  // Check if user has already reviewed this movie
  const userReview = reviewData?.reviews.find(r => r.user.id === session?.user?.id);
  const canAddReview = session?.user && !userReview && !editingReview;

  return (
    <div className="space-y-3 sm:space-y-4 md:space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6 text-flickmate-red" />
          <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-flickmate">
            Reviews & Ratings
          </h2>
        </div>

        {/* Add Review Button */}
        <div className="flex-shrink-0">
          {status === 'loading' ? (
            <div className="animate-pulse">
              <div className="h-8 sm:h-9 md:h-10 w-20 sm:w-24 md:w-32 bg-flickmate-tertiary rounded-lg"></div>
            </div>
          ) : session?.user ? (
            canAddReview && (
              <Button
                onClick={() => setShowForm(true)}
                className="bg-flickmate-red hover:bg-flickmate-red-hover text-white flat text-xs sm:text-sm md:text-base px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-2.5 h-8 sm:h-9 md:h-10 whitespace-nowrap"
              >
                <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                <span className="hidden md:inline">Write Review</span>
                <span className="md:hidden">Review</span>
              </Button>
            )
          ) : (
            <Button
              onClick={() => signIn('google', { callbackUrl: window.location.href })}
              variant="outline"
              className="border-flickmate text-flickmate-text-secondary hover:bg-flickmate-border hover:text-flickmate flat text-xs sm:text-sm md:text-base px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-2.5 h-8 sm:h-9 md:h-10 whitespace-nowrap"
            >
              <LogIn className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              <span className="hidden md:inline">Sign in to Review</span>
              <span className="md:hidden">Sign in</span>
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      {reviewData && (
        <ReviewStats
          averageRating={reviewData.stats.averageRating}
          totalRatings={reviewData.stats.totalRatings}
          totalReviews={reviewData.stats.totalReviews}
          ratingDistribution={reviewData.stats.ratingDistribution}
        />
      )}

      {/* Review Form */}
      {showForm && session?.user && (
        <ReviewForm
          movieId={movieId}
          tvShowId={tvShowId}
          contentType={contentType}
          existingReview={editingReview ? {
            id: editingReview.id,
            title: editingReview.title,
            content: editingReview.content,
            rating: editingReview.rating,
            isSpoiler: editingReview.isSpoiler
          } : undefined}
          onSubmit={handleSubmitReview}
          onCancel={handleCancelForm}
        />
      )}

      {/* Login Prompt for Non-Authenticated Users */}
      {!session?.user && status !== 'loading' && !loading && (
        <Card className="bg-flickmate-secondary border-flickmate backdrop-blur-xl shadow-2xl flat">
          <CardContent className="p-6 md:p-8 text-center">
            <LogIn className="w-12 h-12 text-flickmate-text-muted mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-flickmate mb-2">
              Join the Conversation
            </h3>
            <p className="text-flickmate-text-secondary mb-4">
              Sign in to share your thoughts and read what others are saying about this movie.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => signIn('google', { callbackUrl: window.location.href })}
                className="bg-flickmate-red hover:bg-flickmate-red-hover text-white flat"
              >
                Sign In to Write Review
              </Button>
              <Link href={`/auth/signup?callbackUrl=${encodeURIComponent(window.location.href)}`}>
                <Button variant="outline" className="border-flickmate text-flickmate-text-secondary hover:bg-flickmate-border hover:text-flickmate w-full sm:w-auto flat">
                  Create Account
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reviews List */}
      {reviewData && (
        <>
          <ReviewList
            reviews={reviewData.reviews}
            onEditReview={handleEditReview}
            onDeleteReview={handleDeleteReview}
            loading={loading}
          />

          {/* Load More Button */}
          {reviewData.pagination.page < reviewData.pagination.totalPages && (
            <div className="text-center">
              <Button
                onClick={loadMoreReviews}
                variant="outline"
                className="border-flickmate text-flickmate-text-secondary hover:bg-flickmate-border hover:text-flickmate flat"
              >
                Load More Reviews ({reviewData.pagination.total - reviewData.reviews.length} remaining)
              </Button>
            </div>
          )}
        </>
      )}

      {/* Empty State for Loading */}
      {loading && !reviewData && (
        <div className="space-y-4">
          {[...Array(3)].map((_, index) => (
            <Card key={index} className="bg-flickmate-secondary border-flickmate backdrop-blur-xl shadow-2xl flat">
              <CardContent className="p-4 md:p-6">
                <div className="animate-pulse">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-10 h-10 bg-flickmate-tertiary rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-flickmate-tertiary rounded w-32 mb-2"></div>
                      <div className="h-3 bg-flickmate-tertiary rounded w-20"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-flickmate-tertiary rounded w-full"></div>
                    <div className="h-4 bg-flickmate-tertiary rounded w-3/4"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}