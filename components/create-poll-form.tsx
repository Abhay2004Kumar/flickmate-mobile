'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Plus, X, BarChart3 } from 'lucide-react'
import { toast } from 'sonner'

interface Poll {
  id: string
  title: string
  description?: string
  userId: string
  movieId?: string
  tvShowId?: string
  endsAt?: string
  createdAt: string
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  options: Array<{
    id: string
    text: string
    pollId: string
    _count?: {
      votes: number
    }
  }>
}

interface CreatePollFormProps {
  onPollCreated?: (poll?: Poll) => void
  movieId?: string
  tvShowId?: string
}

export function CreatePollForm({ onPollCreated, movieId, tvShowId }: CreatePollFormProps) {
  const { data: session } = useSession()
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    question: '',
    options: ['', ''],
    multipleChoice: false,
    endsAt: '',
    movieId: movieId || '',
    tvShowId: tvShowId || ''
  })

  const addOption = () => {
    if (formData.options.length < 10) {
      setFormData({
        ...formData,
        options: [...formData.options, '']
      })
    }
  }

  const removeOption = (index: number) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index)
      setFormData({
        ...formData,
        options: newOptions
      })
    }
  }

  const updateOption = (index: number, value: string) => {
    const newOptions = formData.options.map((option, i) => 
      i === index ? value : option
    )
    setFormData({
      ...formData,
      options: newOptions
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!session) {
      toast.error('Please sign in to create polls')
      return
    }

    const validOptions = formData.options.filter(option => option.trim())
    if (!formData.question.trim() || validOptions.length < 2) {
      toast.error('Please provide a question and at least 2 options')
      return
    }

    setLoading(true)
    
    try {
      const response = await fetch('/api/polls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question: formData.question.trim(),
          options: validOptions,
          multipleChoice: formData.multipleChoice,
          endsAt: formData.endsAt || null,
          movieId: formData.movieId || null,
          tvShowId: formData.tvShowId || null
        })
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Poll created successfully!')
        
        // Show badge notifications and trigger stats refresh
        if (data.newBadges && data.newBadges.length > 0) {
          data.newBadges.forEach((badgeName: string) => {
            toast.success(`🏆 Badge earned: ${badgeName}!`, { duration: 5000 })
          })
          // Trigger a custom event to refresh stats
          window.dispatchEvent(new CustomEvent('badgeEarned'))
        }
        
        setFormData({ 
          question: '', 
          options: ['', ''], 
          multipleChoice: false, 
          endsAt: '', 
          movieId: '', 
          tvShowId: '' 
        })
        setIsOpen(false)
        onPollCreated?.(data.data)
      } else {
        toast.error(data.error || 'Failed to create poll')
      }
    } catch (error) {
      console.error('Error creating poll:', error)
      toast.error('Failed to create poll')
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
        <Button className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600">
          <Plus className="w-4 h-4 mr-2" />
          Create Poll
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-gradient-to-br from-slate-900/95 via-blue-900/90 to-slate-900/95 backdrop-blur-xl border-blue-500/20">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-blue-400" />
            Create a New Poll
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Ask the community what they think
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="question" className="text-white">Question *</Label>
            <Input
              id="question"
              placeholder="What would you like to ask?"
              value={formData.question}
              onChange={(e) => setFormData({ ...formData, question: e.target.value })}
              className="bg-black/20 border-white/10 text-white placeholder-gray-400 focus:border-blue-400"
              maxLength={300}
            />
          </div>
          
          <div className="space-y-3">
            <Label className="text-white">Options *</Label>
            {formData.options.map((option, index) => (
              <div key={index} className="flex items-center space-x-2">
                <Input
                  placeholder={`Option ${index + 1}`}
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  className="bg-black/20 border-white/10 text-white placeholder-gray-400 focus:border-blue-400"
                  maxLength={100}
                />
                {formData.options.length > 2 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeOption(index)}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            
            {formData.options.length < 10 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addOption}
                className="border-blue-400/30 text-blue-400 hover:bg-blue-400/10"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Option
              </Button>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="multipleChoice"
                checked={formData.multipleChoice}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, multipleChoice: checked as boolean })
                }
                className="border-blue-400 data-[state=checked]:bg-blue-500"
              />
              <Label htmlFor="multipleChoice" className="text-white text-sm">
                Allow multiple selections
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="endsAt" className="text-white">End Date (Optional)</Label>
              <Input
                id="endsAt"
                type="datetime-local"
                value={formData.endsAt}
                onChange={(e) => setFormData({ ...formData, endsAt: e.target.value })}
                className="bg-black/20 border-white/10 text-white focus:border-blue-400"
                min={new Date().toISOString().slice(0, 16)}
              />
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
              disabled={
                loading || 
                !formData.question.trim() || 
                formData.options.filter(o => o.trim()).length < 2
              }
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              {loading ? 'Creating...' : 'Create Poll'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}