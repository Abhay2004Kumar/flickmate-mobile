'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Edit, Plus, X } from 'lucide-react'
import { toast } from 'sonner'

interface Poll {
  id: string
  question: string
  options: string[]
  userId: string
  user: {
    name?: string
    username?: string
    image?: string
  }
  createdAt: string
  endsAt?: string
  multipleChoice: boolean
  votes: Array<{
    optionIndex: number
    userId: string
  }>
  _count?: {
    votes: number
  }
}

interface EditPollModalProps {
  poll: Poll
  onPollUpdated: (updatedPoll: Poll) => void
  trigger?: React.ReactNode
}

export function EditPollModal({ poll, onPollUpdated, trigger }: EditPollModalProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [question, setQuestion] = useState(poll.question)
  const [options, setOptions] = useState<string[]>(poll.options)
  const [multipleChoice, setMultipleChoice] = useState(poll.multipleChoice)
  const [endsAt, setEndsAt] = useState(
    poll.endsAt ? new Date(poll.endsAt).toISOString().slice(0, 16) : ''
  )

  const addOption = () => {
    if (options.length < 6) {
      setOptions([...options, ''])
    }
  }

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index))
    }
  }

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options]
    newOptions[index] = value
    setOptions(newOptions)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const validOptions = options.filter(opt => opt.trim())
    
    if (!question.trim()) {
      toast.error('Please enter a poll question')
      return
    }

    if (validOptions.length < 2) {
      toast.error('Please provide at least 2 options')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`/api/polls/${poll.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: question.trim(),
          options: validOptions,
          multipleChoice,
          endsAt: endsAt || null
        })
      })

      const data = await response.json()

      if (data.success) {
        onPollUpdated(data.data)
        setOpen(false)
        toast.success('Poll updated successfully!')
      } else {
        toast.error(data.error || 'Failed to update poll')
      }
    } catch (error) {
      console.error('Error updating poll:', error)
      toast.error('Failed to update poll')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset form when closing
      setQuestion(poll.question)
      setOptions(poll.options)
      setMultipleChoice(poll.multipleChoice)
      setEndsAt(poll.endsAt ? new Date(poll.endsAt).toISOString().slice(0, 16) : '')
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
      <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50 sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">Edit Poll</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="question" className="text-gray-300">
              Poll Question
            </Label>
            <Input
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What would you like to ask?"
              className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-gray-400"
              disabled={loading}
            />
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-gray-300">Poll Options</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addOption}
                disabled={options.length >= 6 || loading}
                className="bg-slate-800 border-slate-600 text-gray-300 hover:bg-slate-700"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Option
              </Button>
            </div>
            
            {options.map((option, index) => (
              <div key={index} className="flex items-center space-x-2">
                <Input
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  className="bg-slate-800/50 border-slate-600/50 text-white placeholder:text-gray-400 flex-1"
                  disabled={loading}
                />
                {options.length > 2 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeOption(index)}
                    disabled={loading}
                    className="bg-red-900/20 border-red-500/30 text-red-300 hover:bg-red-900/40 px-2"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          
          <div className="flex items-center justify-between p-4 bg-slate-800/30 rounded-lg">
            <div className="space-y-1">
              <Label className="text-gray-300">Multiple Choice</Label>
              <p className="text-sm text-gray-400">Allow users to select multiple options</p>
            </div>
            <Switch
              checked={multipleChoice}
              onCheckedChange={setMultipleChoice}
              disabled={loading}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="endsAt" className="text-gray-300">
              End Date & Time (Optional)
            </Label>
            <Input
              id="endsAt"
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              className="bg-slate-800/50 border-slate-600/50 text-white"
              disabled={loading}
            />
            <p className="text-xs text-gray-400">
              Leave empty for polls that never expire
            </p>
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
              disabled={loading || !question.trim() || options.filter(opt => opt.trim()).length < 2}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              {loading ? 'Updating...' : 'Update Poll'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}