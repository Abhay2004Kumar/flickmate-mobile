"use client";

import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  onRatingChange?: (rating: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
}

export function StarRating({ 
  rating, 
  onRatingChange, 
  readonly = false, 
  size = 'md',
  showValue = false 
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = React.useState(0);

  const sizeClasses = {
    sm: 'w-4 h-4 sm:w-5 sm:h-5',
    md: 'w-5 h-5 sm:w-6 sm:h-6',
    lg: 'w-6 h-6 sm:w-7 sm:h-7',
  };

  const handleClick = (value: number) => {
    if (!readonly && onRatingChange) {
      onRatingChange(value);
    }
  };

  const handleMouseEnter = (value: number) => {
    if (!readonly) {
      setHoverRating(value);
    }
  };

  const handleMouseLeave = () => {
    if (!readonly) {
      setHoverRating(0);
    }
  };

  const getStarColor = (starNumber: number) => {
    const currentRating = hoverRating || rating;
    const isFilled = starNumber <= currentRating;
    
    if (isFilled) {
      return 'text-amber-400 fill-amber-400 drop-shadow-sm';
    } else {
      return 'text-gray-500 hover:text-amber-300 transition-colors duration-200';
    }
  };

  const getStarGlow = (starNumber: number) => {
    const currentRating = hoverRating || rating;
    const isFilled = starNumber <= currentRating;
    
    if (isFilled) {
      return 'filter drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]';
    }
    return '';
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
      <div className="star-rating-container flex items-center justify-center sm:justify-start flex-wrap gap-1 sm:gap-1.5 max-w-full">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star, index) => {
          const currentRating = hoverRating || rating;
          const isFilled = star <= currentRating;
          
          return (
            <button
              key={star}
              type="button"
              className={`
                ${sizeClasses[size]} 
                relative
                transition-all duration-300 ease-out
                flex-shrink-0
                ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-125 active:scale-110'}
                ${getStarColor(star)}
                ${getStarGlow(star)}
                ${!readonly && !isFilled ? 'hover:drop-shadow-[0_0_6px_rgba(251,191,36,0.3)]' : ''}
                ${isFilled ? 'animate-pulse' : ''}
              `}
              style={{
                animationDelay: isFilled ? `${index * 50}ms` : '0ms',
                animationDuration: isFilled ? '1.5s' : '0s',
                animationIterationCount: isFilled ? '1' : '0'
              }}
              onClick={() => handleClick(star)}
              onMouseEnter={() => handleMouseEnter(star)}
              onMouseLeave={handleMouseLeave}
              disabled={readonly}
            >
              <Star 
                className="w-full h-full transition-all duration-200"
                strokeWidth={isFilled ? 1.5 : 1}
              />
              {/* Subtle inner glow for filled stars */}
              {isFilled && (
                <div className="absolute inset-0 bg-gradient-to-br from-amber-300/20 to-amber-600/20 rounded-full blur-sm -z-10" />
              )}
            </button>
          );
        })}
      </div>
      
      {showValue && (
        <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
          <div className="flex items-center gap-1">
            <span className="text-lg sm:text-xl font-bold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
              {rating > 0 ? rating : '—'}
            </span>
            <span className="text-sm text-flickmate-text-muted font-medium">
              / 10
            </span>
          </div>
          {rating > 0 && (
            <div className="text-xs text-flickmate-text-muted">
              ({rating >= 8 ? 'Excellent' : rating >= 6 ? 'Good' : rating >= 4 ? 'Fair' : 'Poor'})
            </div>
          )}
        </div>
      )}
    </div>
  );
}