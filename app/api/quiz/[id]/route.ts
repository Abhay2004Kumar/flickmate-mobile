import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { QuizQuestion } from '@/lib/gemini'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        questions: true,
        createdAt: true,
        _count: {
          select: {
            attempts: true
          }
        }
      }
    })

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 })
    }

    return NextResponse.json({ quiz })

  } catch (error) {
    console.error('Quiz fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const body = await request.json()
    const { answers, timeSpent } = body

    if (!Array.isArray(answers)) {
      return NextResponse.json({ error: 'Answers must be an array' }, { status: 400 })
    }

    // Get quiz with questions
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      select: {
        id: true,
        questions: true
      }
    })

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 })
    }

    const questions = quiz.questions as unknown as QuizQuestion[]
    
    // Calculate score
    let score = 0
    const maxScore = questions.length
    
    for (let i = 0; i < Math.min(answers.length, questions.length); i++) {
      if (answers[i] === questions[i].correctAnswer) {
        score++
      }
    }

    // Save quiz attempt
    const attempt = await prisma.quizAttempt.create({
      data: {
        userId: session.user.id,
        quizId: id,
        answers: answers,
        score,
        maxScore,
        timeSpent: timeSpent || null
      }
    })

    // Calculate points based on score (10 points per correct answer, bonus for perfect score)
    const pointsEarned = score * 10 + (score === maxScore ? 50 : 0)

    // Update user points and check for badges
    let newBadges: string[] = []
    try {
      const { updateUserPoints } = await import('@/lib/points')
      const result = await updateUserPoints(session.user.id, pointsEarned, 'quiz')
      newBadges = result.newBadges || []
    } catch (pointsError) {
      console.error('Error updating points:', pointsError)
      // Fallback to simple points update
      await prisma.user.update({
        where: { id: session.user.id },
        data: { points: { increment: pointsEarned } }
      })
    }

    // Prepare results with correct answers
    const results = questions.map((question, index) => ({
      question: question.question,
      options: question.options,
      correctAnswer: question.correctAnswer,
      userAnswer: answers[index] ?? -1,
      isCorrect: answers[index] === question.correctAnswer,
      explanation: question.explanation,
      difficulty: question.difficulty
    }))

    return NextResponse.json({
      success: true,
      attempt: {
        id: attempt.id,
        score,
        maxScore,
        percentage: Math.round((score / maxScore) * 100),
        pointsEarned,
        timeSpent,
        newBadges: newBadges.length > 0 ? newBadges : undefined
      },
      results
    })

  } catch (error) {
    console.error('Quiz submission error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}