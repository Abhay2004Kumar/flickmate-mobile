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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Brain, Loader2, Plus, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

interface Quiz {
  id: string
  title: string
  description: string
  questionsCount: number
}

interface CreateQuizFormProps {
  onQuizCreated?: (quiz: Quiz) => void
}

export function CreateQuizForm({ onQuizCreated }: CreateQuizFormProps) {
  const { data: session } = useSession()
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    topic: '',
    type: '' as 'movie' | 'actor' | ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.topic.trim() || !formData.type) {
      toast.error('Please fill in all fields')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: formData.topic.trim(),
          type: formData.type
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create quiz')
      }

      const result = await response.json()
      
      if (result.success) {
        toast.success('Quiz created successfully! 🎉')
        setFormData({ topic: '', type: '' })
        setOpen(false)
        onQuizCreated?.(result.quiz)
      } else {
        throw new Error('Failed to create quiz')
      }
    } catch (error) {
      console.error('Quiz creation error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create quiz')
    } finally {
      setIsLoading(false)
    }
  }

  if (!session?.user) {
    return (
      <Link href="/auth/signup?callbackUrl=/community">
        <Button 
          variant="outline" 
          size="sm" 
          className="bg-gradient-to-r from-blue-500/20 to-indigo-500/20 hover:from-blue-500/30 hover:to-indigo-500/30 border-blue-500/50 text-white"
        >
          <LogIn className="w-4 h-4 mr-2" />
          Sign in to Create Quiz
        </Button>
      </Link>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 hover:from-purple-500/30 hover:to-pink-500/30 border-purple-500/50 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create AI Quiz
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-slate-700">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Brain className="w-5 h-5 text-purple-400" />
            Create AI Quiz
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Let AI generate a quiz based on a movie or actor. Test your knowledge and challenge the community!
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="type" className="text-white">Quiz Type</Label>
            <Select
              value={formData.type}
              onValueChange={(value: 'movie' | 'actor') => 
                setFormData(prev => ({ ...prev, type: value }))
              }
            >
              <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                <SelectValue placeholder="Select quiz type" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-600">
                <SelectItem value="movie" className="text-white hover:bg-slate-700">
                  🎬 Movie Quiz
                </SelectItem>
                <SelectItem value="actor" className="text-white hover:bg-slate-700">
                  🎭 Actor Quiz
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="topic" className="text-white">
              {formData.type === 'movie' ? 'Movie Name' : formData.type === 'actor' ? 'Actor Name' : 'Topic'}
            </Label>
            <Input
              id="topic"
              placeholder={
                formData.type === 'movie' 
                  ? 'e.g., The Dark Knight, Inception, Avengers'
                  : formData.type === 'actor'
                  ? 'e.g., Leonardo DiCaprio, Meryl Streep'
                  : 'Enter movie or actor name'
              }
              value={formData.topic}
              onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
              className="bg-slate-800 border-slate-600 text-white placeholder:text-gray-400"
              disabled={isLoading}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isLoading}
              className="bg-transparent border-slate-600 text-white hover:bg-slate-700"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !formData.topic.trim() || !formData.type}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4 mr-2" />
                  Create Quiz
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}