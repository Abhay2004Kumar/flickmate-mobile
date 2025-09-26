"use client";

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { StarRating } from '@/components/ui/star-rating';
import { Progress } from '@/components/ui/progress';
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
    <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50 backdrop-blur-xl shadow-2xl">
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4 md:mb-6">
          <TrendingUp className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg md:text-xl font-semibold text-white">
            User Ratings & Reviews
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {/* Overall Rating */}
          <div className="text-center md:text-left">
            {averageRating ? (
              <>
                <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                  <span className="text-3xl md:text-4xl font-bold text-white">
                    {averageRating}
                  </span>
                  <div className="text-slate-400">
                    <StarRating rating={averageRating} readonly size="md" />
                  </div>
                </div>
                <p className="text-slate-400 text-sm">
                  Based on {totalRatings} rating{totalRatings !== 1 ? 's' : ''}
                </p>
              </>
            ) : (
              <div className="text-center md:text-left py-4">
                <Star className="w-8 h-8 text-slate-500 mx-auto md:mx-0 mb-2" />
                <p className="text-slate-400">No ratings yet</p>
              </div>
            )}

            {totalReviews > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-700/50">
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <MessageSquare className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-300 font-medium">
                    {totalReviews} Review{totalReviews !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Rating Distribution */}
          {totalRatings > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-slate-300 mb-3">
                Rating Distribution
              </h4>
              {ratingDistribution
                .slice()
                .reverse()
                .map(({ rating, count }) => {
                  const percentage = totalRatings > 0 ? (count / totalRatings) * 100 : 0;
                  
                  return (
                    <div key={rating} className="flex items-center gap-2 text-sm">
                      <div className="flex items-center gap-1 w-8">
                        <span className="text-slate-400 text-xs">{rating}</span>
                        <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                      </div>
                      <div className="flex-1">
                        <Progress 
                          value={percentage} 
                          className="h-2 bg-slate-800"
                        />
                      </div>
                      <span className="text-slate-400 text-xs w-8 text-right">
                        {count}
                      </span>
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