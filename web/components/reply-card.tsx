'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { 
  Heart, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Clock,
  Reply as ReplyIcon
} from 'lucide-react'
import { ReplyForm } from './reply-form'
import { toast } from 'sonner'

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

interface ReplyCardProps {
  reply: Reply
  onReplyUpdated: (reply: Reply) => void
  onReplyDeleted: (replyId: string) => void
  onNestedReply?: (reply: Reply) => void
  isNested?: boolean
}

export function ReplyCard({ 
  reply, 
  onReplyUpdated, 
  onReplyDeleted, 
  onNestedReply,
  isNested = false 
}: ReplyCardProps) {
  const { data: session } = useSession()
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(reply.content)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showReplyForm, setShowReplyForm] = useState(false)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(reply._count.likes)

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

  const handleEdit = async () => {
    if (!editContent.trim()) {
      toast.error('Reply content cannot be empty')
      return
    }

    setIsUpdating(true)

    try {
      const response = await fetch(`/api/replies/${reply.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: editContent.trim()
        })
      })

      const data = await response.json()

      if (data.success) {
        onReplyUpdated(data.data)
        setIsEditing(false)
        toast.success('Reply updated successfully!')
      } else {
        toast.error(data.error || 'Failed to update reply')
      }
    } catch (error) {
      console.error('Error updating reply:', error)
      toast.error('Failed to update reply')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)

    try {
      const response = await fetch(`/api/replies/${reply.id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        onReplyDeleted(reply.id)
        toast.success('Reply deleted successfully')
      } else {
        toast.error(data.error || 'Failed to delete reply')
      }
    } catch (error) {
      console.error('Error deleting reply:', error)
      toast.error('Failed to delete reply')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleLike = async () => {
    if (!session?.user) {
      toast.error('Please sign in to like replies')
      return
    }

    try {
      const response = await fetch(`/api/replies/${reply.id}/like`, {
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

  const isOwner = session?.user?.id === reply.userId

  return (
    <div className={`${isNested ? 'ml-8 border-l-2 border-slate-600/30 pl-4' : ''}`}>
      <div className="bg-slate-800/20 rounded-lg p-4 border border-slate-600/20">
        {/* Reply Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <Avatar className="w-8 h-8">
              <AvatarImage src={reply.user.image || ''} />
              <AvatarFallback className="text-xs">
                {(reply.user.name || reply.user.username || 'U')[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <span className="font-medium text-white text-sm">
                {reply.user.username || reply.user.name || 'Anonymous'}
              </span>
              <div className="flex items-center space-x-1 text-gray-400 text-xs">
                <Clock className="w-3 h-3" />
                <span>{formatTimeAgo(reply.createdAt)}</span>
                {reply.createdAt !== reply.updatedAt && (
                  <span>(edited)</span>
                )}
              </div>
            </div>
          </div>
          
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-gray-400 hover:text-white">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50">
                <DropdownMenuItem 
                  onClick={() => setIsEditing(true)}
                  className="text-gray-300 hover:text-white hover:bg-slate-800/50 cursor-pointer"
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Reply
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-slate-700/50" />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <DropdownMenuItem 
                      onSelect={(e) => e.preventDefault()}
                      className="text-red-300 hover:text-red-200 hover:bg-red-900/20 cursor-pointer"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Reply
                    </DropdownMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-white">Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription className="text-gray-300">
                        This action cannot be undone. This will permanently delete your reply
                        {reply._count.children > 0 && ' and all nested replies'}.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="bg-slate-800 border-slate-600 text-gray-300 hover:bg-slate-700">
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        {isDeleting ? 'Deleting...' : 'Delete'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Reply Content */}
        {isEditing ? (
          <div className="space-y-3">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-slate-700/50 border border-slate-600/50 text-white placeholder:text-gray-400 rounded-md p-3 min-h-[80px] resize-none"
              disabled={isUpdating}
            />
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleEdit}
                disabled={isUpdating || !editContent.trim()}
                size="sm"
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {isUpdating ? 'Saving...' : 'Save'}
              </Button>
              <Button
                onClick={() => {
                  setIsEditing(false)
                  setEditContent(reply.content)
                }}
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white"
                disabled={isUpdating}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-gray-200 text-sm leading-relaxed mb-3">
              {reply.content}
            </p>

            {/* Reply Actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLike}
                  className={`text-xs ${
                    liked ? 'text-pink-400 hover:text-pink-300' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 mr-1 ${liked ? 'fill-current' : ''}`} />
                  {likeCount}
                </Button>
                
                {!isNested && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowReplyForm(!showReplyForm)}
                    className="text-xs text-gray-400 hover:text-white"
                  >
                    <ReplyIcon className="w-4 h-4 mr-1" />
                    Reply
                  </Button>
                )}
                
                {reply._count.children > 0 && (
                  <span className="text-xs text-gray-400">
                    {reply._count.children} {reply._count.children === 1 ? 'reply' : 'replies'}
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Nested Reply Form */}
      {showReplyForm && !isNested && (
        <div className="mt-3 ml-8">
          <ReplyForm
            discussionId={reply.discussionId}
            parentId={reply.id}
            onReplyCreated={(newReply) => {
              onNestedReply?.(newReply)
              setShowReplyForm(false)
            }}
            onCancel={() => setShowReplyForm(false)}
            placeholder="Reply to this comment..."
            compact
          />
        </div>
      )}

      {/* Nested Replies */}
      {reply.children && reply.children.length > 0 && (
        <div className="mt-3 space-y-3">
          {reply.children.map((childReply) => (
            <ReplyCard
              key={childReply.id}
              reply={childReply}
              onReplyUpdated={onReplyUpdated}
              onReplyDeleted={onReplyDeleted}
              isNested={true}
            />
          ))}
        </div>
      )}
    </div>
  )
}