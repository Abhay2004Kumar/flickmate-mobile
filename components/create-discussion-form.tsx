'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog'

import { Plus } from 'lucide-react'
import { toast } from 'sonner'

interface Discussion {
  id: string
  title: string
  content: string
  userId: string
  createdAt: string
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
}

interface CreateDiscussionFormProps {
  onDiscussionCreated?: (discussion?: Discussion) => void
}

export function CreateDiscussionForm({ onDiscussionCreated }: CreateDiscussionFormProps) {
  const { data: session } = useSession()
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    content: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!session) {
      toast.error('Please sign in to create discussions')
      return
    }

    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)
    
    try {
      const response = await fetch('/api/discussions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          content: formData.content.trim()
        })
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Discussion created successfully!')
        
        // Show badge notifications and trigger stats refresh
        if (data.newBadges && data.newBadges.length > 0) {
          data.newBadges.forEach((badgeName: string) => {
            toast.success(`🏆 Badge earned: ${badgeName}!`, { duration: 5000 })
          })
          // Trigger a custom event to refresh stats
          window.dispatchEvent(new CustomEvent('badgeEarned'))
        }
        
        setFormData({ title: '', content: '' })
        setIsOpen(false)
        onDiscussionCreated?.(data.data)
      } else {
        toast.error(data.error || 'Failed to create discussion')
      }
    } catch (error) {
      console.error('Error creating discussion:', error)
      toast.error('Failed to create discussion')
    } finally {
      setLoading(false)
    }
  }

  if (!session) {
    return null
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
          <Plus className="w-4 h-4 mr-2" />
          New Discussion
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-gradient-to-br from-slate-900/95 via-purple-900/90 to-slate-900/95 backdrop-blur-xl border-purple-500/20">
        <DialogHeader>
          <DialogTitle className="text-white">Start a New Discussion</DialogTitle>
          <DialogDescription className="text-gray-300">
            Share your thoughts and connect with the community
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-white">Title *</Label>
            <Input
              id="title"
              placeholder="What's on your mind?"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="bg-black/20 border-white/10 text-white placeholder-gray-400 focus:border-purple-400"
              maxLength={200}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="content" className="text-white">Content *</Label>
            <Textarea
              id="content"
              placeholder="Share your thoughts, ask questions, or start a debate..."
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="bg-black/20 border-white/10 text-white placeholder-gray-400 focus:border-purple-400 min-h-[120px]"
              maxLength={2000}
            />
            <div className="text-xs text-gray-400 text-right">
              {formData.content.length}/2000 characters
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsOpen(false)}
              className="text-gray-300 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !formData.title.trim() || !formData.content.trim()}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              {loading ? 'Creating...' : 'Create Discussion'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}