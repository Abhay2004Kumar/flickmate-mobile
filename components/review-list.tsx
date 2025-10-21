"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { Textarea } from '@/components/ui/textarea';
import { EmojiPicker } from '@/components/ui/emoji-picker';
import { 
  MoreVertical, 
  Edit, 
  Trash2, 
  AlertTriangle, 
  Calendar,
  MessageSquare,
  Eye,
  EyeOff,
  Send,
  Heart,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Collapsible,
  CollapsibleContent,
} from '@/components/ui/collapsible';
import { useSession, signIn } from 'next-auth/react';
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

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    username?: string;
    name?: string;
    image?: string;
  };
}

interface LikeStatus {
  isLiked: boolean;
  likesCount: number;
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
  const [likeStatuses, setLikeStatuses] = useState<Record<string, LikeStatus>>({});
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [loadingComments, setLoadingComments] = useState<Record<string, boolean>>({});
  const [submittingComment, setSubmittingComment] = useState<Record<string, boolean>>({});
  const [likingReview, setLikingReview] = useState<Record<string, boolean>>({});

  const toggleSpoiler = (reviewId: string) => {
    setSpoilerVisibility(prev => ({
      ...prev,
      [reviewId]: !prev[reviewId]
    }));
  };

  // Load like status for each review
  useEffect(() => {
    const loadLikeStatuses = async () => {
      const statuses: Record<string, LikeStatus> = {};
      
      for (const review of reviews) {
        try {
          const response = await fetch(`/api/reviews/${review.id}/likes`);
          if (response.ok) {
            const status = await response.json();
            statuses[review.id] = status;
          } else {
            // Fallback to review data if API fails
            statuses[review.id] = {
              isLiked: false,
              likesCount: review.likesCount
            };
          }
        } catch {
          statuses[review.id] = {
            isLiked: false,
            likesCount: review.likesCount
          };
        }
      }
      
      setLikeStatuses(statuses);
    };

    if (reviews.length > 0) {
      loadLikeStatuses();
    }
  }, [reviews]);

  const handleLike = async (reviewId: string) => {
    if (!session?.user) {
      toast.error('Please sign in to like reviews');
      signIn('google', { callbackUrl: window.location.href });
      return;
    }

    if (likingReview[reviewId]) return;

    setLikingReview(prev => ({ ...prev, [reviewId]: true }));

    try {
      const currentStatus = likeStatuses[reviewId];
      const method = currentStatus?.isLiked ? 'DELETE' : 'POST';
      
      const response = await fetch(`/api/reviews/${reviewId}/likes`, {
        method
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update like');
      }

      // Update like status optimistically
      setLikeStatuses(prev => ({
        ...prev,
        [reviewId]: {
          isLiked: !currentStatus?.isLiked,
          likesCount: currentStatus?.isLiked 
            ? (currentStatus.likesCount - 1) 
            : ((currentStatus?.likesCount || 0) + 1)
        }
      }));

    } catch (error) {
      console.error('Error updating like:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update like');
    } finally {
      setLikingReview(prev => ({ ...prev, [reviewId]: false }));
    }
  };

  const loadComments = async (reviewId: string) => {
    if (loadingComments[reviewId]) return;

    setLoadingComments(prev => ({ ...prev, [reviewId]: true }));

    try {
      const response = await fetch(`/api/reviews/${reviewId}/comments`);
      
      if (!response.ok) {
        throw new Error('Failed to load comments');
      }

      const data = await response.json();
      setComments(prev => ({ ...prev, [reviewId]: data.comments }));
    } catch (error) {
      console.error('Error loading comments:', error);
      toast.error('Failed to load comments');
    } finally {
      setLoadingComments(prev => ({ ...prev, [reviewId]: false }));
    }
  };

  const toggleComments = async (reviewId: string) => {
    const isCurrentlyShown = showComments[reviewId];
    
    setShowComments(prev => ({ ...prev, [reviewId]: !isCurrentlyShown }));
    
    if (!isCurrentlyShown && !comments[reviewId]) {
      await loadComments(reviewId);
    }
  };

  const handleSubmitComment = async (reviewId: string) => {
    if (!session?.user) {
      toast.error('Please sign in to comment on reviews');
      signIn('google', { callbackUrl: window.location.href });
      return;
    }

    const content = newComment[reviewId]?.trim();
    if (!content) {
      toast.error('Comment cannot be empty');
      return;
    }

    if (submittingComment[reviewId]) return;

    setSubmittingComment(prev => ({ ...prev, [reviewId]: true }));

    try {
      const response = await fetch(`/api/reviews/${reviewId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add comment');
      }

      const data = await response.json();
      
      // Update comments list
      setComments(prev => ({
        ...prev,
        [reviewId]: [data.comment, ...(prev[reviewId] || [])]
      }));

      // Clear the comment input
      setNewComment(prev => ({ ...prev, [reviewId]: '' }));

      toast.success('Comment added successfully');
    } catch (error) {
      console.error('Error adding comment:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to add comment');
    } finally {
      setSubmittingComment(prev => ({ ...prev, [reviewId]: false }));
    }
  };

  const handleEmojiSelect = (reviewId: string, emoji: string) => {
    setNewComment(prev => ({
      ...prev,
      [reviewId]: (prev[reviewId] || '') + emoji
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
                        className="text-slate-400 hover:text-white h-9 w-9 sm:h-8 sm:w-8 p-0 btn-touch"
                      >
                        <MoreVertical className="w-5 h-5 sm:w-4 sm:h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-gradient-to-br from-slate-900/95 via-purple-900/90 to-slate-900/95 backdrop-blur-xl border-purple-500/20 shadow-2xl shadow-purple-500/10 dropdown-mobile">
                      <DropdownMenuItem 
                        onClick={() => onEditReview(review)}
                        className="text-white hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-pink-600/20 focus:bg-gradient-to-r focus:from-purple-600/20 focus:to-pink-600/20 active:bg-gradient-to-r active:from-purple-600/30 active:to-pink-600/30 cursor-pointer transition-all duration-200 border-l-2 border-transparent hover:border-purple-400"
                      >
                        <Edit className="w-5 h-5 sm:w-4 sm:h-4 mr-3 sm:mr-2 text-purple-300" />
                        Edit Review
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleDelete(review.id)}
                        disabled={deletingId === review.id}
                        className="text-red-300 hover:bg-gradient-to-r hover:from-red-600/20 hover:to-red-500/20 focus:bg-gradient-to-r focus:from-red-600/20 focus:to-red-500/20 active:bg-gradient-to-r active:from-red-600/30 active:to-red-500/30 cursor-pointer transition-all duration-200 border-l-2 border-transparent hover:border-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
                        variant="destructive"
                      >
                        <Trash2 className="w-5 h-5 sm:w-4 sm:h-4 mr-3 sm:mr-2 text-red-400" />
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
              <div className="pt-3 border-t border-slate-700/50">
                <div className="flex items-center gap-4 mb-3">
                  <button 
                    onClick={() => handleLike(review.id)}
                    disabled={likingReview[review.id] || !session?.user || session.user.id === review.user.id}
                    className={`flex items-center gap-2 transition-colors ${
                      likeStatuses[review.id]?.isLiked 
                        ? 'text-red-400 hover:text-red-300' 
                        : 'text-slate-400 hover:text-purple-300'
                    } ${!session?.user || session.user.id === review.user.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <Heart 
                      className={`w-4 h-4 ${likeStatuses[review.id]?.isLiked ? 'fill-current' : ''}`} 
                    />
                    <span className="text-sm">
                      {likeStatuses[review.id]?.likesCount ?? review.likesCount}
                    </span>
                    {!session?.user && (
                      <span className="text-xs text-slate-500">Sign in to like</span>
                    )}
                  </button>
                  
                  <button 
                    onClick={() => toggleComments(review.id)}
                    className="flex items-center gap-2 text-slate-400 hover:text-purple-300 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span className="text-sm">
                      {comments[review.id]?.length ?? review.commentsCount}
                    </span>
                    {showComments[review.id] ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                </div>

                {/* Comments Section */}
                <Collapsible open={showComments[review.id]}>
                  <CollapsibleContent>
                    <div className="space-y-3 mt-3">
                      {/* Add Comment Form */}
                      {session?.user && session.user.id !== review.user.id && (
                        <div className="flex gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={session.user.image || undefined} />
                            <AvatarFallback className="bg-gradient-to-br from-purple-600 to-pink-600 text-white text-xs">
                              {session.user.name?.charAt(0) || session.user.email?.charAt(0) || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="relative">
                              <Textarea
                                placeholder="Write a comment... 😊"
                                value={newComment[review.id] || ''}
                                onChange={(e) => setNewComment(prev => ({ 
                                  ...prev, 
                                  [review.id]: e.target.value 
                                }))}
                                className="bg-slate-800/50 border-slate-600 text-slate-200 placeholder-slate-400 resize-none pr-12"
                                rows={2}
                                maxLength={1000}
                              />
                              <div className="absolute bottom-2 right-2">
                                <EmojiPicker onEmojiSelect={(emoji) => handleEmojiSelect(review.id, emoji)} />
                              </div>
                            </div>
                            {/* Quick Reactions */}
                            <div className="flex items-center gap-1 mt-2 mb-2">
                              <span className="text-xs text-slate-500 mr-2">Quick:</span>
                              {['🎬', '⭐', '🔥', '😍', '😱', '😭', '😂'].map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleEmojiSelect(review.id, emoji + ' ')}
                                  className="text-lg hover:scale-110 transition-transform p-1 rounded hover:bg-slate-700/50"
                                  title={`Add ${emoji}`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                            
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-slate-500">
                                  {(newComment[review.id] || '').length}/1000
                                </span>
                              </div>
                              <Button
                                onClick={() => handleSubmitComment(review.id)}
                                disabled={
                                  submittingComment[review.id] || 
                                  !newComment[review.id]?.trim()
                                }
                                size="sm"
                                className="bg-purple-600 hover:bg-purple-700"
                              >
                                <Send className="w-3 h-3 mr-1" />
                                Comment
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {!session?.user && (
                        <div className="text-center py-4">
                          <p className="text-slate-400 text-sm mb-2">Sign in to comment on this review</p>
                          <Button 
                            onClick={() => signIn('google', { callbackUrl: window.location.href })}
                            size="sm" 
                            variant="outline" 
                            className="border-slate-600 text-slate-300 hover:bg-slate-800"
                          >
                            Sign In
                          </Button>
                        </div>
                      )}

                      {/* Comments List */}
                      {loadingComments[review.id] ? (
                        <div className="space-y-3">
                          {[...Array(3)].map((_, idx) => (
                            <div key={idx} className="flex gap-3 animate-pulse">
                              <div className="w-8 h-8 bg-slate-700 rounded-full"></div>
                              <div className="flex-1 space-y-2">
                                <div className="h-3 bg-slate-700 rounded w-24"></div>
                                <div className="h-4 bg-slate-700 rounded w-full"></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : comments[review.id] && comments[review.id].length > 0 ? (
                        <div className="space-y-3">
                          {comments[review.id].map((comment) => {
                            const commentAuthorName = comment.user.name || comment.user.username || 'Anonymous';
                            const commentAuthorInitials = commentAuthorName.split(' ').map(n => n[0]).join('').toUpperCase();
                            
                            return (
                              <div key={comment.id} className="flex gap-3 bg-slate-800/30 p-3 rounded-lg">
                                <Avatar className="w-8 h-8">
                                  <AvatarImage src={comment.user.image || undefined} />
                                  <AvatarFallback className="bg-gradient-to-br from-blue-600 to-purple-600 text-white text-xs">
                                    {commentAuthorInitials}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-slate-200 text-sm">
                                      {commentAuthorName}
                                    </span>
                                    <span className="text-xs text-slate-500">
                                      {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                                    </span>
                                  </div>
                                  <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap break-words">
                                    {comment.content}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : showComments[review.id] && (
                        <p className="text-slate-400 text-sm text-center py-4">
                          No comments yet. Be the first to comment!
                        </p>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}