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
      <div className="flex items-center justify-center p-6 card-flickmate">
        <div className="text-center">
          <MessageSquare className="w-8 h-8 mx-auto mb-2 text-flickmate-text-muted" />
          <p className="text-flickmate mb-2">Join the conversation</p>
          <p className="text-sm text-flickmate-text-muted">Sign in to reply to this discussion</p>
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
    <div className={`card-flickmate ${compact ? 'p-4' : 'p-6'}`}>
      <div className="flex items-start space-x-3">
        <Avatar className={compact ? "w-8 h-8" : "w-10 h-10"}>
          <AvatarImage src={session.user.image || ''} />
          <AvatarFallback className="text-sm bg-flickmate-red text-white">
            {(session.user.name || session.user.email || 'U')[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
        
        <form onSubmit={handleSubmit} className="flex-1 space-y-3">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            className={`input-flickmate resize-none ${
              compact ? 'min-h-[80px]' : 'min-h-[100px]'
            }`}
            disabled={isSubmitting}
          />
          
          <div className="flex items-center justify-between">
            <div className="text-xs text-flickmate-text-muted">
              {parentId ? 'Replying to a comment' : 'Adding a reply to the discussion'}
            </div>
            
            <div className="flex items-center space-x-2">
              {onCancel && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onCancel}
                  className="text-flickmate-text-muted hover:text-flickmate"
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || !content.trim()}
                className="btn-flickmate-primary"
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