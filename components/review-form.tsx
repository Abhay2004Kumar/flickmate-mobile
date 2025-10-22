"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StarRating } from '@/components/ui/star-rating';
import { Switch } from '@/components/ui/switch';
import { AlertTriangle, Send, Edit3 } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';

interface ReviewFormProps {
  movieId?: string;
  tvShowId?: string;
  contentType: 'movie' | 'tv';
  existingReview?: {
    id: string;
    title?: string;
    content: string;
    rating?: number;
    isSpoiler: boolean;
  };
  onSubmit: () => void;
  onCancel?: () => void;
}

export function ReviewForm({ movieId, tvShowId, contentType, existingReview, onSubmit, onCancel }: ReviewFormProps) {
  const { data: session } = useSession();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: existingReview?.title || '',
    content: existingReview?.content || '',
    rating: existingReview?.rating || 0,
    isSpoiler: existingReview?.isSpoiler || false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!session?.user) {
      toast.error('Please sign in to submit a review');
      return;
    }

    if (!formData.content.trim()) {
      toast.error('Please write a review');
      return;
    }

    setIsSubmitting(true);

    try {
      const url = existingReview 
        ? `/api/reviews/${existingReview.id}`
        : '/api/reviews';
      
      const method = existingReview ? 'PUT' : 'POST';

      const contentId = contentType === 'movie' ? movieId : tvShowId;
      const contentPayload = contentType === 'movie' 
        ? { movieId: contentId }
        : { tvShowId: contentId };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...contentPayload,
          ...formData,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to submit review');
      }

      toast.success(existingReview ? 'Review updated successfully!' : 'Review submitted successfully!');
      onSubmit();
      
      if (!existingReview) {
        setFormData({
          title: '',
          content: '',
          rating: 0,
          isSpoiler: false,
        });
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="bg-flickmate-secondary border-flickmate backdrop-blur-xl shadow-2xl flat">
      <CardContent className="p-4 sm:p-5 md:p-6">
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <Edit3 className="w-4 h-4 sm:w-5 sm:h-5 text-flickmate-red" />
          <h3 className="text-base sm:text-lg md:text-xl font-semibold text-flickmate">
            {existingReview ? 'Edit Your Review' : 'Write a Review'}
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 md:space-y-6">
          {/* Rating */}
          <div>
            <Label className="text-flickmate text-xs sm:text-sm font-medium mb-2 block">
              Rating (Optional)
            </Label>
            <div className="px-2 sm:px-0">
              <StarRating
                rating={formData.rating}
                onRatingChange={(rating) => setFormData(prev => ({ ...prev, rating }))}
                size="md"
                showValue
              />
            </div>
          </div>

          {/* Title */}
          <div>
            <Label htmlFor="review-title" className="text-flickmate text-xs sm:text-sm font-medium mb-2 block">
              Title (Optional)
            </Label>
            <Input
              id="review-title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Give your review a title..."
              className="bg-flickmate-tertiary/50 border-flickmate text-flickmate placeholder-flickmate-text-muted text-sm sm:text-base"
              maxLength={100}
            />
          </div>

          {/* Content */}
          <div>
            <Label htmlFor="review-content" className="text-flickmate text-xs sm:text-sm font-medium mb-2 block">
              Your Review *
            </Label>
            <Textarea
              id="review-content"
              value={formData.content}
              onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Share your thoughts about this movie..."
              className="bg-flickmate-tertiary/50 border-flickmate text-flickmate placeholder-flickmate-text-muted min-h-[100px] sm:min-h-[120px] resize-none text-sm sm:text-base"
              maxLength={2000}
              required
            />
            <p className="text-xs text-flickmate-text-muted mt-1">
              {formData.content.length}/2000 characters
            </p>
          </div>

          {/* Spoiler Warning */}
          <div className="flex items-center justify-between p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-400" />
              <div>
                <p className="text-sm font-medium text-orange-200">Contains Spoilers</p>
                <p className="text-xs text-orange-300/70">
                  Check this if your review reveals plot details
                </p>
              </div>
            </div>
            <Switch
              checked={formData.isSpoiler}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isSpoiler: checked }))}
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
            <Button
              type="submit"
              disabled={isSubmitting || !formData.content.trim()}
              className="flex-1 bg-flickmate-red hover:bg-flickmate-red-hover text-white flat text-sm sm:text-base py-2.5 sm:py-3"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  {existingReview ? 'Updating...' : 'Submitting...'}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  {existingReview ? 'Update Review' : 'Submit Review'}
                </div>
              )}
            </Button>
            
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="flex-1 border-flickmate text-flickmate-text-secondary hover:bg-flickmate-border hover:text-flickmate flat text-sm sm:text-base py-2.5 sm:py-3"
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}