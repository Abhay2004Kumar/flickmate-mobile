import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { geminiService } from '@/lib/gemini'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { topic, type, movieId, tvShowId } = body

    if (!topic || !type) {
      return NextResponse.json({ error: 'Topic and type are required' }, { status: 400 })
    }

    if (type !== 'movie' && type !== 'actor') {
      return NextResponse.json({ error: 'Type must be either "movie" or "actor"' }, { status: 400 })
    }

    // Generate quiz questions using Gemini AI
    const questions = await geminiService.generateQuiz(topic, type)

    if (questions.length === 0) {
      return NextResponse.json({ error: 'Failed to generate quiz questions' }, { status: 500 })
    }

    // Create quiz in database
    const quiz = await prisma.quiz.create({
      data: {
        userId: session.user.id,
        title: `${type === 'movie' ? 'Movie' : 'Actor'} Quiz: ${topic}`,
        description: `Test your knowledge about ${topic}`,
        topic,
        topicType: type,
        questions: JSON.parse(JSON.stringify(questions)),
        movieId: movieId || null,
        tvShowId: tvShowId || null,
      },
    })

    // Check and award badges for quiz creation
    try {
      const { checkAndAwardBadges } = await import('@/lib/badges')
      await checkAndAwardBadges(session.user.id)
    } catch (badgeError) {
      console.error('Error checking badges:', badgeError)
      // Don't fail the quiz creation if badge checking fails
    }

    return NextResponse.json({ 
      success: true, 
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        questionsCount: questions.length
      }
    })

  } catch (error) {
    console.error('Quiz generation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    const quizzes = await prisma.quiz.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        createdAt: true,
        _count: {
          select: {
            attempts: true
          }
        }
      }
    })

    const total = await prisma.quiz.count()

    return NextResponse.json({
      quizzes,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Quiz fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}