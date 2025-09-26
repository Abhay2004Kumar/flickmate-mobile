'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowLeft, 
  Heart, 
  MessageCircle, 
  Clock, 
  Share2,
  MoreVertical,
  Edit,
  Trash2
} from 'lucide-react'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { ReplyForm } from '@/components/reply-form'
import { ReplyCard } from '@/components/reply-card'
import { EditDiscussionModal } from '@/components/edit-discussion-modal'
import { toast } from 'sonner'

interface Discussion {
  id: string
  title: string
  content: string
  userId: string
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  createdAt: string
  updatedAt?: string
  isPinned?: boolean
  isLocked?: boolean
  _count?: {
    replies: number
    likes: number
  }
  isLikedByUser?: boolean
}

interface Reply {
  id: string
  content: string
  userId: string
  discussionId: string
  parentId?: string
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  createdAt: string
  updatedAt: string
  children?: Reply[]
  _count: {
    likes: number
    children: number
  }
}

export default function DiscussionPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session } = useSession()
  const router = useRouter()
  const [discussion, setDiscussion] = useState<Discussion | null>(null)
  const [replies, setReplies] = useState<Reply[]>([])
  const [loading, setLoading] = useState(true)
  const [repliesLoading, setRepliesLoading] = useState(false)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [discussionId, setDiscussionId] = useState<string>('')

  useEffect(() => {
    const getParams = async () => {
      const resolvedParams = await params
      setDiscussionId(resolvedParams.id)
    }
    getParams()
  }, [params])

  const fetchDiscussion = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/discussions/${discussionId}`)
      const data = await response.json()

      if (data.success) {
        setDiscussion(data.data)
        // Initialize like count and liked state from API response
        setLikeCount(data.data._count?.likes || 0)
        setLiked(data.data.isLikedByUser || false)
      } else {
        toast.error('Discussion not found')
        router.push('/community')
      }
    } catch (error) {
      console.error('Error fetching discussion:', error)
      toast.error('Failed to load discussion')
      router.push('/community')
    } finally {
      setLoading(false)
    }
  }, [discussionId, router])

  const fetchReplies = useCallback(async () => {
    try {
      setRepliesLoading(true)
      const response = await fetch(`/api/discussions/${discussionId}/replies`)
      const data = await response.json()

      if (data.success) {
        setReplies(data.data)
      }
    } catch (error) {
      console.error('Error fetching replies:', error)
      toast.error('Failed to load replies')
    } finally {
      setRepliesLoading(false)
    }
  }, [discussionId])

  useEffect(() => {
    if (discussionId) {
      fetchDiscussion()
      fetchReplies()
    }
  }, [discussionId, fetchDiscussion, fetchReplies])

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  const handleLike = async () => {
    if (!session?.user) {
      toast.error('Please sign in to like discussions')
      return
    }

    try {
      const response = await fetch(`/api/discussions/${discussionId}/like`, {
        method: 'POST'
      })

      const data = await response.json()

      if (data.success) {
        setLiked(data.data.liked)
        setLikeCount(data.data.likeCount)
      } else {
        toast.error(data.error || 'Failed to toggle like')
      }
    } catch (error) {
      console.error('Error toggling like:', error)
      toast.error('Failed to toggle like')
    }
  }

  const handleDeleteDiscussion = async () => {
    try {
      const response = await fetch(`/api/discussions/${discussionId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Discussion deleted successfully')
        router.push('/community')
      } else {
        toast.error(data.error || 'Failed to delete discussion')
      }
    } catch (error) {
      console.error('Error deleting discussion:', error)
      toast.error('Failed to delete discussion')
    }
  }

  const handleReplyCreated = (newReply: Reply) => {
    setReplies(prev => [newReply, ...prev])
  }

  const handleReplyUpdated = (updatedReply: Reply) => {
    setReplies(prev => prev.map(reply => 
      reply.id === updatedReply.id ? updatedReply : reply
    ))
  }

  const handleReplyDeleted = (replyId: string) => {
    setReplies(prev => prev.filter(reply => reply.id !== replyId))
  }

  const handleNestedReply = (newReply: Reply) => {
    // Add nested reply to parent reply's children
    setReplies(prev => prev.map(reply => {
      if (reply.id === newReply.parentId) {
        return {
          ...reply,
          children: [...(reply.children || []), newReply],
          _count: {
            ...reply._count,
            children: reply._count.children + 1
          }
        }
      }
      return reply
    }))
  }

  const handleDiscussionUpdated = (updatedDiscussion: Discussion) => {
    setDiscussion(updatedDiscussion)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-12 bg-gray-300/20 rounded-lg w-1/3"></div>
              <div className="h-32 bg-gray-300/20 rounded-lg"></div>
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-24 bg-gray-300/20 rounded-lg"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!discussion) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Discussion Not Found</h1>
          <p className="text-gray-400 mb-4">The discussion you&apos;re looking for doesn&apos;t exist.</p>
          <Button onClick={() => router.push('/community')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Community
          </Button>
        </div>
      </div>
    )
  }

  const isOwner = session?.user?.id === discussion.userId

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Back Button */}
          <Button 
            variant="ghost" 
            onClick={() => router.back()}
            className="text-gray-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Community
          </Button>

          {/* Discussion Card */}
          <Card className="bg-gradient-to-br from-slate-900/50 via-purple-900/20 to-slate-900/50 backdrop-blur-xl border-purple-500/20">
            <CardContent className="p-8">
              {/* Discussion Header */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-4">
                    {discussion.isPinned && (
                      <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                        Pinned
                      </Badge>
                    )}
                    {discussion.isLocked && (
                      <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                        Locked
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-4">
                    {discussion.title}
                  </h1>
                </div>
                
                {isOwner && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-gray-400 hover:text-white">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50">
                      <EditDiscussionModal
                        discussion={discussion}
                        onDiscussionUpdated={handleDiscussionUpdated}
                        trigger={
                          <DropdownMenuItem 
                            onSelect={(e) => e.preventDefault()}
                            className="text-gray-300 hover:text-white hover:bg-slate-800/50 cursor-pointer"
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Discussion
                          </DropdownMenuItem>
                        }
                      />
                      <DropdownMenuSeparator className="bg-slate-700/50" />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem 
                            onSelect={(e) => e.preventDefault()}
                            className="text-red-300 hover:text-red-200 hover:bg-red-900/20 cursor-pointer"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Discussion
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="text-white">Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription className="text-gray-300">
                              This action cannot be undone. This will permanently delete your discussion
                              and all associated replies.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="bg-slate-800 border-slate-600 text-gray-300 hover:bg-slate-700">
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={handleDeleteDiscussion}
                              className="bg-red-600 hover:bg-red-700 text-white"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>

              {/* Discussion Content */}
              <div className="prose prose-invert max-w-none mb-6">
                <p className="text-gray-200 leading-relaxed whitespace-pre-wrap">
                  {discussion.content}
                </p>
              </div>

              {/* Discussion Meta */}
              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={discussion.user.image || ''} />
                      <AvatarFallback className="text-xs">
                        {(discussion.user.name || discussion.user.username || 'U')[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-gray-300">
                      {discussion.user.username || discussion.user.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1 text-gray-400 text-sm">
                    <Clock className="w-3 h-3" />
                    <span>{formatTimeAgo(discussion.createdAt)}</span>
                    {discussion.createdAt !== discussion.updatedAt && (
                      <span>(edited)</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLike}
                    className={`${
                      liked ? 'text-pink-400 hover:text-pink-300' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 mr-1 ${liked ? 'fill-current' : ''}`} />
                    {likeCount}
                  </Button>
                  
                  <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                    <MessageCircle className="w-4 h-4 mr-1" />
                    {discussion._count?.replies || replies.length}
                  </Button>
                  
                  <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reply Form */}
          {!discussion.isLocked && (
            <ReplyForm
              discussionId={discussionId}
              onReplyCreated={handleReplyCreated}
              placeholder="Join the discussion..."
            />
          )}

          {/* Replies Section */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white">
              Replies ({replies.length})
            </h2>
            
            {repliesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-24 bg-gray-300/20 rounded-lg"></div>
                  </div>
                ))}
              </div>
            ) : replies.length === 0 ? (
              <Card className="bg-slate-800/30 backdrop-blur-xl border-slate-600/30">
                <CardContent className="p-8 text-center">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-semibold text-white mb-2">No replies yet</h3>
                  <p className="text-gray-300">
                    {discussion.isLocked 
                      ? "This discussion is locked and cannot receive new replies."
                      : "Be the first to join the conversation!"
                    }
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {replies.map((reply) => (
                  <ReplyCard
                    key={reply.id}
                    reply={reply}
                    onReplyUpdated={handleReplyUpdated}
                    onReplyDeleted={handleReplyDeleted}
                    onNestedReply={handleNestedReply}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}