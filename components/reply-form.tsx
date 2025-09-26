'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { MessageSquare, Send } from 'lucide-react'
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
  _count: {
    likes: number
    children: number
  }
}

interface ReplyFormProps {
  discussionId: string
  parentId?: string
  onReplyCreated: (reply: Reply) => void
  onCancel?: () => void
  placeholder?: string
  compact?: boolean
}

export function ReplyForm({ 
  discussionId, 
  parentId, 
  onReplyCreated, 
  onCancel,
  placeholder = "Share your thoughts...",
  compact = false
}: ReplyFormProps) {
  const { data: session } = useSession()
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!session?.user) {
    return (
      <div className="flex items-center justify-center p-6 bg-slate-800/30 rounded-lg border border-slate-600/30">
        <div className="text-center">
          <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-400" />
          <p className="text-gray-300 mb-2">Join the conversation</p>
          <p className="text-sm text-gray-400">Sign in to reply to this discussion</p>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!content.trim()) {
      toast.error('Please enter a reply')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/discussions/${discussionId}/replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: content.trim(),
          parentId
        })
      })

      const data = await response.json()

      if (data.success) {
        onReplyCreated(data.data)
        setContent('')
        toast.success(parentId ? 'Reply added successfully!' : 'Reply posted successfully!')
      } else {
        toast.error(data.error || 'Failed to post reply')
      }
    } catch (error) {
      console.error('Error posting reply:', error)
      toast.error('Failed to post reply')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={`bg-slate-800/30 rounded-lg border border-slate-600/30 ${compact ? 'p-4' : 'p-6'}`}>
      <div className="flex items-start space-x-3">
        <Avatar className={compact ? "w-8 h-8" : "w-10 h-10"}>
          <AvatarImage src={session.user.image || ''} />
          <AvatarFallback className="text-sm">
            {(session.user.name || session.user.email || 'U')[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
        
        <form onSubmit={handleSubmit} className="flex-1 space-y-3">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            className={`bg-slate-700/50 border-slate-600/50 text-white placeholder:text-gray-400 resize-none ${
              compact ? 'min-h-[80px]' : 'min-h-[100px]'
            }`}
            disabled={isSubmitting}
          />
          
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-400">
              {parentId ? 'Replying to a comment' : 'Adding a reply to the discussion'}
            </div>
            
            <div className="flex items-center space-x-2">
              {onCancel && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onCancel}
                  className="text-gray-400 hover:text-white"
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || !content.trim()}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {isSubmitting ? (
                  'Posting...'
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    {parentId ? 'Reply' : 'Post Reply'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}