'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Edit } from 'lucide-react'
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
}

interface EditDiscussionModalProps {
  discussion: Discussion
  onDiscussionUpdated: (updatedDiscussion: Discussion) => void
  trigger?: React.ReactNode
}

export function EditDiscussionModal({ discussion, onDiscussionUpdated, trigger }: EditDiscussionModalProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [title, setTitle] = useState(discussion.title)
  const [content, setContent] = useState(discussion.content)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !content.trim()) {
      toast.error('Please fill in all fields')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`/api/discussions/${discussion.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim()
        })
      })

      const data = await response.json()

      if (data.success) {
        onDiscussionUpdated(data.data)
        setOpen(false)
        toast.success('Discussion updated successfully!')
      } else {
        toast.error(data.error || 'Failed to update discussion')
      }
    } catch (error) {
      console.error('Error updating discussion:', error)
      toast.error('Failed to update discussion')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset form when closing
      setTitle(discussion.title)
      setContent(discussion.content)
    }
    setOpen(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
            <Edit className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50 sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-white">Edit Discussion</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-gray-300">
              Discussion Title
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter discussion title..."
              className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-gray-400"
              disabled={loading}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="content" className="text-gray-300">
              Content
            </Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-gray-400 min-h-[120px]"
              disabled={loading}
            />
          </div>
          
          <div className="flex justify-end space-x-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setOpen(false)}
              className="bg-slate-800 border-slate-600 text-gray-300 hover:bg-slate-700"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={loading || !title.trim() || !content.trim()}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              {loading ? 'Updating...' : 'Update Discussion'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}