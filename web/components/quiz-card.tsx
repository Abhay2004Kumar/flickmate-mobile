'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Brain,
  Users,
  Clock,
  Trophy,
  Play,
  Target,
  LogIn
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface Quiz {
  id: string
  title: string
  description?: string
  createdAt: string
  userId: string
  user?: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  _count?: {
    attempts: number
  }
}

interface QuizCardProps {
  quiz: Quiz
}

export function QuizCard({ quiz }: QuizCardProps) {
  const { data: session } = useSession()
  const [isStarting, setIsStarting] = useState(false)

  const handleStartQuiz = () => {
    setIsStarting(true)
    // Navigation will be handled by the Link component
  }

  const formatDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true })
    } catch {
      return 'Unknown'
    }
  }

  const getQuizType = () => {
    if (quiz.title.toLowerCase().includes('actor')) {
      return { type: 'Actor', icon: '🎭' }
    }
    return { type: 'Movie', icon: '🎬' }
  }

  const quizType = getQuizType()

  return (
    <Card className="card-flickmate transition-all duration-200 hover:scale-[1.02]">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3 flex-1">
            <div className="p-2 bg-flickmate-red/20 rounded-lg">
              <Brain className="w-5 h-5 text-flickmate-red" />
            </div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-white text-lg font-semibold line-clamp-2">
                {quiz.title}
              </CardTitle>
              {quiz.description && (
                <p className="text-flickmate-secondary text-sm mt-1 line-clamp-2">
                  {quiz.description}
                </p>
              )}
            </div>
          </div>
          <Badge 
            variant="secondary" 
            className="bg-flickmate-red/20 text-flickmate-red border-0 shrink-0"
          >
            {quizType.icon} {quizType.type}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Quiz Stats */}
        <div className="flex items-center justify-between text-sm text-flickmate-secondary">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Users className="w-4 h-4" />
              <span>{quiz._count?.attempts || 0} attempts</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{formatDate(quiz.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Creator Info */}
        {quiz.user && (
          <div className="flex items-center space-x-2 py-2 px-3 bg-flickmate-secondary/10 rounded-lg">
            <Avatar className="w-6 h-6">
              <AvatarImage src={quiz.user.image || undefined} />
              <AvatarFallback className="text-xs bg-flickmate-red text-white">
                {quiz.user.name?.[0] || quiz.user.username?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-flickmate-secondary">
              Created by {quiz.user.name || quiz.user.username || 'Unknown User'}
            </span>
          </div>
        )}

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center space-x-2 text-sm text-flickmate-secondary">
            <Target className="w-4 h-4" />
            <span>10 questions</span>
          </div>
          
          {session?.user ? (
            <Link href={`/quiz/${quiz.id}`}>
              <Button
                onClick={handleStartQuiz}
                disabled={isStarting}
                className="btn-flickmate-primary"
              >
                <Play className="w-4 h-4 mr-2" />
                {isStarting ? 'Starting...' : 'Take Quiz'}
              </Button>
            </Link>
          ) : (
            <Link href="/auth/signup?callbackUrl=/community">
              <Button
                className="btn-flickmate-primary"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign in to Take Quiz
              </Button>
            </Link>
          )}
        </div>

        {/* Personal Best (if user has attempted) */}
        {session?.user && quiz._count && quiz._count.attempts > 0 && (
          <div className="border-t border-flickmate-secondary/20 pt-3 mt-3">
            <div className="flex items-center space-x-2 text-sm text-flickmate-red">
              <Trophy className="w-4 h-4" />
              <span>View your best score and try again!</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}