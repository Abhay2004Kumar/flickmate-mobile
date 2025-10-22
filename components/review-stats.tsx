"use client";

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { StarRating } from '@/components/ui/star-rating';
import { MessageSquare, Star, TrendingUp } from 'lucide-react';

interface ReviewStatsProps {
  averageRating: number | null;
  totalRatings: number;
  totalReviews: number;
  ratingDistribution: { rating: number; count: number }[];
}

export function ReviewStats({ 
  averageRating, 
  totalRatings, 
  totalReviews, 
  ratingDistribution 
}: ReviewStatsProps) {
  if (totalReviews === 0 && totalRatings === 0) {
    return null;
  }

  return (
    <Card className="bg-flickmate-secondary border-flickmate backdrop-blur-xl shadow-2xl flat">
      <CardContent className="p-3 sm:p-4 md:p-6">
        <div className="flex items-center gap-2 mb-3 sm:mb-4 md:mb-6">
          <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-flickmate-red" />
          <h3 className="text-base sm:text-lg md:text-xl font-semibold text-flickmate">
            User Ratings & Reviews
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Overall Rating */}
          <div className="text-center lg:text-left">
            {averageRating ? (
              <>
                <div className="flex flex-col lg:flex-row items-center lg:items-start gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
                      {averageRating.toFixed(1)}
                    </span>
                    <div className="flex flex-col items-start">
                      <span className="text-xs text-flickmate-text-muted uppercase tracking-wider">
                        out of 10
                      </span>
                      <div className="text-xs text-flickmate-text-muted">
                        {averageRating >= 8 ? '⭐ Excellent' : 
                         averageRating >= 6 ? '👍 Good' : 
                         averageRating >= 4 ? '👌 Fair' : '👎 Poor'}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mb-3">
                  <StarRating rating={averageRating} readonly size="sm" />
                </div>
                <p className="text-flickmate-text-secondary text-xs sm:text-sm font-medium">
                  Based on {totalRatings.toLocaleString()} rating{totalRatings !== 1 ? 's' : ''}
                </p>
              </>
            ) : (
              <div className="text-center lg:text-left py-4">
                <Star className="w-6 h-6 sm:w-8 sm:h-8 text-flickmate-text-muted mx-auto lg:mx-0 mb-2" />
                <p className="text-flickmate-text-secondary text-sm">No ratings yet</p>
              </div>
            )}

            {totalReviews > 0 && (
              <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-flickmate">
                <div className="flex items-center justify-center lg:justify-start gap-2">
                  <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 text-flickmate-text-muted" />
                  <span className="text-flickmate-text-secondary font-medium text-sm sm:text-base">
                    {totalReviews} Review{totalReviews !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Rating Distribution */}
          {totalRatings > 0 && (
            <div className="space-y-2 sm:space-y-3 mt-4 lg:mt-0">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <div className="w-1 h-4 bg-gradient-to-b from-amber-400 to-amber-600 rounded-full"></div>
                <h4 className="text-sm sm:text-base font-semibold text-flickmate">
                  Rating Distribution
                </h4>
              </div>
              {ratingDistribution
                .slice()
                .reverse()
                .map(({ rating, count }) => {
                  const percentage = totalRatings > 0 ? (count / totalRatings) * 100 : 0;
                  const isHighRating = rating >= 8;
                  const isMediumRating = rating >= 6 && rating < 8;
                  
                  return (
                    <div key={rating} className="group flex items-center gap-2 sm:gap-3 text-xs sm:text-sm p-2 rounded-lg hover:bg-flickmate-tertiary/30 transition-colors duration-200">
                      <div className="flex items-center gap-1 w-8 sm:w-10 flex-shrink-0">
                        <span className="text-flickmate font-medium text-xs sm:text-sm">{rating}</span>
                        <Star className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                          isHighRating ? 'text-amber-400 fill-amber-400' :
                          isMediumRating ? 'text-amber-500 fill-amber-500' :
                          'text-gray-500 fill-gray-500'
                        }`} />
                      </div>
                      <div className="flex-1 relative">
                        <div className="h-2 sm:h-2.5 bg-flickmate-tertiary rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-700 ease-out ${
                              isHighRating ? 'bg-gradient-to-r from-amber-400 to-amber-500' :
                              isMediumRating ? 'bg-gradient-to-r from-amber-500 to-amber-600' :
                              'bg-gradient-to-r from-gray-500 to-gray-600'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <div className="absolute -top-6 left-0 text-xs text-flickmate-text-muted opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          {percentage.toFixed(1)}%
                        </div>
                      </div>
                      <div className="flex flex-col items-end w-8 sm:w-10 flex-shrink-0">
                        <span className="text-flickmate font-medium text-xs sm:text-sm">
                          {count}
                        </span>
                        <span className="text-flickmate-text-muted text-xs">
                          {count === 1 ? 'vote' : 'votes'}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}