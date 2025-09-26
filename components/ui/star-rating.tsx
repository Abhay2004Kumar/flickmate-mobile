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
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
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
    const isHalfFilled = starNumber - 0.5 <= currentRating && currentRating < starNumber;

    if (isFilled) {
      return 'text-yellow-400 fill-yellow-400';
    } else if (isHalfFilled) {
      return 'text-yellow-400 fill-yellow-400/50';
    } else {
      return 'text-gray-400';
    }
  };

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
          <button
            key={star}
            type="button"
            className={`${sizeClasses[size]} transition-colors duration-200 ${
              readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'
            } ${getStarColor(star)}`}
            onClick={() => handleClick(star)}
            onMouseEnter={() => handleMouseEnter(star)}
            onMouseLeave={handleMouseLeave}
            disabled={readonly}
          >
            <Star className="w-full h-full" />
          </button>
        ))}
      </div>
      {showValue && (
        <span className="text-sm text-gray-400 ml-2">
          {rating > 0 ? `${rating}/10` : 'No rating'}
        </span>
      )}
    </div>
  );
}