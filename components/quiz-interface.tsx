'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Brain,
  Clock,
  Trophy,
  CheckCircle,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Flag
} from 'lucide-react'
import { toast } from 'sonner'

interface QuizQuestion {
  question: string
  options: string[]
  correctAnswer: number
  difficulty: 'easy' | 'medium' | 'hard'
  explanation: string
}

interface Quiz {
  id: string
  title: string
  description?: string
  questions: QuizQuestion[]
}

interface QuizResult {
  question: string
  options: string[]
  correctAnswer: number
  userAnswer: number
  isCorrect: boolean
  explanation: string
  difficulty: string
}

interface QuizAttempt {
  id: string
  score: number
  maxScore: number
  percentage: number
  pointsEarned: number
  timeSpent?: number
}

interface QuizInterfaceProps {
  quiz: Quiz
}

export function QuizInterface({ quiz }: QuizInterfaceProps) {
  const router = useRouter()
  const { data: session } = useSession()
  
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<number[]>(new Array(quiz.questions.length).fill(-1))
  const [timeSpent, setTimeSpent] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState<QuizResult[]>([])
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null)
  const [startTime] = useState(Date.now())

  useEffect(() => {
    if (!session) {
      router.push('/auth/signup')
      return
    }

    const timer = setInterval(() => {
      setTimeSpent(Math.floor((Date.now() - startTime) / 1000))
    }, 1000)

    return () => clearInterval(timer)
  }, [session, router, startTime])

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...answers]
    newAnswers[currentQuestion] = answerIndex
    setAnswers(newAnswers)
  }

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    }
  }

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1)
    }
  }

  const handleSubmit = async () => {
    if (!session?.user) {
      toast.error('Please sign in to submit your quiz')
      return
    }

    // Check if all questions are answered
    const unansweredCount = answers.filter(answer => answer === -1).length
    if (unansweredCount > 0) {
      const proceed = confirm(`You have ${unansweredCount} unanswered questions. Submit anyway?`)
      if (!proceed) return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/quiz/${quiz.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          answers,
          timeSpent
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to submit quiz')
      }

      const result = await response.json()
      
      if (result.success) {
        setAttempt(result.attempt)
        setResults(result.results)
        setShowResults(true)
        
        // Show success message
        toast.success(`Quiz completed! You scored ${result.attempt.score}/${result.attempt.maxScore} and earned ${result.attempt.pointsEarned} points! 🎉`)
        
        // Show badge notifications if any were earned
        if (result.attempt.newBadges && result.attempt.newBadges.length > 0) {
          setTimeout(() => {
            result.attempt.newBadges.forEach((badgeName: string, index: number) => {
              setTimeout(() => {
                toast.success(`🏆 Badge Earned: ${badgeName}!`, {
                  duration: 5000,
                  description: 'Check your profile to see all your badges!'
                })
              }, index * 1000)
            })
          }, 1000)
        }
      } else {
        throw new Error('Failed to submit quiz')
      }
    } catch (error) {
      console.error('Quiz submission error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to submit quiz')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500/20 text-green-300 border-green-500/30'
      case 'medium': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
      case 'hard': return 'bg-red-500/20 text-red-300 border-red-500/30'
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30'
    }
  }

  if (showResults && attempt && results.length > 0) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Results Header */}
        <Card className="card-flickmate">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-flickmate-red/20 rounded-full">
                <Trophy className="w-12 h-12 text-flickmate-red" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-flickmate mb-2">
              Quiz Completed!
            </CardTitle>
            <div className="flex justify-center space-x-6 text-lg">
              <div className="text-center">
                <div className="text-2xl font-bold text-flickmate">{attempt.score}/{attempt.maxScore}</div>
                <div className="text-flickmate-text-secondary">Score</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{attempt.percentage}%</div>
                <div className="text-flickmate-text-secondary">Accuracy</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-flickmate-red">+{attempt.pointsEarned}</div>
                <div className="text-flickmate-text-secondary">Points</div>
              </div>
              {attempt.timeSpent && (
                <div className="text-center">
                  <div className="text-2xl font-bold text-flickmate-red">{formatTime(attempt.timeSpent)}</div>
                  <div className="text-flickmate-text-secondary">Time</div>
                </div>
              )}
            </div>
          </CardHeader>
        </Card>

        {/* Detailed Results */}
        <div className="space-y-4">
          {results.map((result, index) => (
            <Card
              key={index}
              className={`card-flickmate ${
                result.isCorrect
                  ? 'border-green-500/30'
                  : 'border-red-500/30'
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    {result.isCorrect ? (
                      <CheckCircle className="w-6 h-6 text-green-400" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-400" />
                    )}
                    <div>
                      <CardTitle className="text-flickmate text-lg">
                        Question {index + 1}
                      </CardTitle>
                      <Badge className={getDifficultyColor(result.difficulty)}>
                        {result.difficulty}
                      </Badge>
                    </div>
                  </div>
                </div>
                <p className="text-flickmate-text-secondary text-lg mt-3">{result.question}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  {result.options.map((option, optionIndex) => (
                    <div
                      key={optionIndex}
                      className={`p-3 rounded-lg border ${
                        optionIndex === result.correctAnswer
                          ? 'bg-green-500/20 border-green-500/50 text-green-100'
                          : optionIndex === result.userAnswer && !result.isCorrect
                          ? 'bg-red-500/20 border-red-500/50 text-red-100'
                          : 'bg-white/5 border-white/10 text-gray-200'
                      }`}
                    >
                      <span className="font-medium">
                        {String.fromCharCode(65 + optionIndex)}. {option}
                      </span>
                      {optionIndex === result.correctAnswer && (
                        <Badge className="ml-2 bg-green-500/20 text-green-300 border-green-500/30">
                          Correct
                        </Badge>
                      )}
                      {optionIndex === result.userAnswer && !result.isCorrect && (
                        <Badge className="ml-2 bg-red-500/20 text-red-300 border-red-500/30">
                          Your Answer
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
                
                {result.explanation && (
                  <div className="bg-flickmate-red/10 border border-flickmate-red/20 rounded-lg p-3 mt-3">
                    <p className="text-flickmate-text-secondary text-sm">
                      <strong>Explanation:</strong> {result.explanation}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between">
          <Button
            onClick={() => router.push('/community')}
            variant="outline"
            className="bg-transparent border-flickmate-red/30 text-flickmate hover:bg-flickmate-red/10"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Community
          </Button>
          <Button
            onClick={() => router.refresh()}
            className="btn-flickmate-primary"
          >
            Take Another Quiz
          </Button>
        </div>
      </div>
    )
  }

  const currentQ = quiz.questions[currentQuestion]
  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100
  const answeredCount = answers.filter(answer => answer !== -1).length

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Quiz Header */}
      <Card className="card-flickmate">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Brain className="w-6 h-6 text-flickmate-red" />
              <div>
                <CardTitle className="text-flickmate text-xl">{quiz.title}</CardTitle>
                {quiz.description && (
                  <p className="text-flickmate-text-secondary text-sm mt-1">{quiz.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-4 text-sm">
              <div className="flex items-center space-x-1 text-flickmate-text-secondary">
                <Clock className="w-4 h-4" />
                <span>{formatTime(timeSpent)}</span>
              </div>
              <Badge className="bg-flickmate-red/20 text-flickmate-red border-flickmate-red/30">
                {currentQuestion + 1} of {quiz.questions.length}
              </Badge>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-flickmate-text-secondary">
              <span>Progress: {answeredCount}/{quiz.questions.length} answered</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </CardHeader>
      </Card>

      {/* Current Question */}
      <Card className="card-flickmate">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-flickmate-red/20 rounded-lg">
                <span className="text-flickmate-red font-bold">Q{currentQuestion + 1}</span>
              </div>
              <Badge className={getDifficultyColor(currentQ.difficulty)}>
                {currentQ.difficulty}
              </Badge>
            </div>
            <div className="text-sm text-flickmate-text-secondary">
              {answers[currentQuestion] !== -1 ? '✓ Answered' : 'Not answered'}
            </div>
          </div>
          <CardTitle className="text-flickmate text-xl mt-4">
            {currentQ.question}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentQ.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswerSelect(index)}
              className={`w-full text-left p-4 rounded-lg border transition-all duration-200 ${
                answers[currentQuestion] === index
                  ? 'bg-flickmate-red/30 border-flickmate-red text-flickmate ring-2 ring-flickmate-red/50'
                  : 'bg-flickmate-dark/50 border-flickmate-border text-flickmate-text-secondary hover:bg-flickmate-dark/70 hover:border-flickmate-red/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {String.fromCharCode(65 + index)}. {option}
                </span>
                {answers[currentQuestion] === index && (
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-5 h-5 text-flickmate-red" />
                    <span className="text-flickmate-red text-sm font-semibold">Selected</span>
                  </div>
                )}
              </div>
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          onClick={handlePrevious}
          disabled={currentQuestion === 0}
          variant="outline"
          className="bg-transparent border-flickmate-red/30 text-flickmate hover:bg-flickmate-red/10 disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>

        <div className="flex items-center space-x-3">
          {currentQuestion === quiz.questions.length - 1 ? (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="btn-flickmate-primary"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Flag className="w-4 h-4 mr-2" />
                  Submit Quiz
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={currentQuestion === quiz.questions.length - 1}
              className="btn-flickmate-primary"
            >
              Next
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}