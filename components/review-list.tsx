"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { 
  MoreVertical, 
  Edit, 
  Trash2, 
  AlertTriangle, 
  Calendar,
  ThumbsUp,
  MessageSquare,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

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

interface ReviewListProps {
  reviews: Review[];
  onEditReview: (review: Review) => void;
  onDeleteReview: (reviewId: string) => void;
  loading?: boolean;
}

export function ReviewList({ reviews, onEditReview, onDeleteReview, loading }: ReviewListProps) {
  const { data: session } = useSession();
  const [spoilerVisibility, setSpoilerVisibility] = useState<Record<string, boolean>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const toggleSpoiler = (reviewId: string) => {
    setSpoilerVisibility(prev => ({
      ...prev,
      [reviewId]: !prev[reviewId]
    }));
  };

  const handleDelete = async (reviewId: string) => {
    if (!session?.user) {
      toast.error('Please sign in to delete reviews');
      return;
    }

    if (!confirm('Are you sure you want to delete this review?')) {
      return;
    }

    setDeletingId(reviewId);

    try {
      const response = await fetch(`/api/reviews/${reviewId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete review');
      }

      toast.success('Review deleted successfully');
      onDeleteReview(reviewId);
    } catch (error) {
      console.error('Error deleting review:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete review');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, index) => (
          <Card key={index} className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50">
            <CardContent className="p-4 md:p-6">
              <div className="animate-pulse">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 bg-slate-700 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-slate-700 rounded w-32 mb-2"></div>
                    <div className="h-3 bg-slate-700 rounded w-20"></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-slate-700 rounded w-full"></div>
                  <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                  <div className="h-4 bg-slate-700 rounded w-1/2"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50">
        <CardContent className="p-6 md:p-8 text-center">
          <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No Reviews Yet</h3>
          <p className="text-slate-400">
            Be the first to share your thoughts about this movie!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {reviews.map((review, index) => {
        const isOwner = session?.user?.id === review.user.id;
        const showSpoiler = spoilerVisibility[review.id];
        const displayName = review.user.name || review.user.username || 'Anonymous';
        const userInitials = displayName.split(' ').map(n => n[0]).join('').toUpperCase();

        return (
          <Card 
            key={review.id} 
            className={`bg-gradient-to-br from-slate-900/80 to-slate-800/60 border-slate-700/50 backdrop-blur-xl shadow-xl hover:shadow-purple-500/10 transition-all duration-300 animate-fade-in`}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <CardContent className="p-4 md:p-6">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3 flex-1">
                  <Avatar className="w-10 h-10 md:w-12 md:h-12 ring-2 ring-slate-600/50">
                    <AvatarImage src={review.user.image || undefined} alt={displayName} />
                    <AvatarFallback className="bg-gradient-to-br from-purple-600 to-pink-600 text-white font-semibold">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-white truncate">{displayName}</h4>
                      {isOwner && (
                        <Badge variant="secondary" className="text-xs bg-purple-500/20 text-purple-300 border-purple-500/30">
                          You
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs md:text-sm text-slate-400">
                      <Calendar className="w-3 h-3" />
                      <span>{formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}</span>
                      {review.createdAt !== review.updatedAt && (
                        <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                          Edited
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {isOwner && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-slate-400 hover:text-white h-8 w-8 p-0"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700">
                      <DropdownMenuItem 
                        onClick={() => onEditReview(review)}
                        className="text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Review
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleDelete(review.id)}
                        disabled={deletingId === review.id}
                        className="text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete Review
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              {/* Rating */}
              {review.rating && (
                <div className="mb-3">
                  <StarRating rating={review.rating} readonly size="sm" showValue />
                </div>
              )}

              {/* Title */}
              {review.title && (
                <h5 className="font-semibold text-white mb-3 text-base md:text-lg">
                  {review.title}
                </h5>
              )}

              {/* Spoiler Warning */}
              {review.isSpoiler && !showSpoiler && (
                <div className="mb-4 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-orange-400" />
                      <span className="text-sm font-medium text-orange-200">
                        This review contains spoilers
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleSpoiler(review.id)}
                      className="border-orange-500/30 text-orange-300 hover:bg-orange-500/20 h-8 px-3"
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      Show
                    </Button>
                  </div>
                </div>
              )}

              {/* Content */}
              {(!review.isSpoiler || showSpoiler) && (
                <div className="mb-4">
                  {review.isSpoiler && (
                    <div className="flex items-center justify-between mb-2">
                      <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Spoiler Content
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleSpoiler(review.id)}
                        className="text-slate-400 hover:text-white h-8 px-2"
                      >
                        <EyeOff className="w-3 h-3 mr-1" />
                        Hide
                      </Button>
                    </div>
                  )}
                  
                  <p className="text-slate-300 leading-relaxed whitespace-pre-wrap text-sm md:text-base">
                    {review.content}
                  </p>
                </div>
              )}

              {/* Engagement */}
              <div className="flex items-center gap-4 pt-3 border-t border-slate-700/50">
                <button className="flex items-center gap-1 text-slate-400 hover:text-purple-300 transition-colors">
                  <ThumbsUp className="w-4 h-4" />
                  <span className="text-sm">{review.likesCount}</span>
                </button>
                <button className="flex items-center gap-1 text-slate-400 hover:text-purple-300 transition-colors">
                  <MessageSquare className="w-4 h-4" />
                  <span className="text-sm">{review.commentsCount}</span>
                </button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}