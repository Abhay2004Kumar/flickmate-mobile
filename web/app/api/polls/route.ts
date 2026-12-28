import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { awardBadgeForAction } from '@/lib/badges'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const movieId = searchParams.get('movieId')
    const tvShowId = searchParams.get('tvShowId')
    const active = searchParams.get('active') === 'true'

    const skip = (page - 1) * limit

    const where: {
      movieId?: string
      tvShowId?: string
      OR?: Array<{ endsAt: null } | { endsAt: { gt: Date } }>
    } = {}
    
    if (movieId) where.movieId = movieId
    if (tvShowId) where.tvShowId = tvShowId
    if (active) {
      where.OR = [
        { endsAt: null },
        { endsAt: { gt: new Date() } }
      ]
    }

    const polls = await prisma.poll.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true
          }
        },
        votes: {
          select: {
            optionIndex: true,
            userId: true
          }
        },
        _count: {
          select: {
            votes: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    })

    const total = await prisma.poll.count({ where })

    return NextResponse.json({
      success: true,
      data: polls,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Error fetching polls:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch polls' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { question, options, movieId, tvShowId, endsAt, multipleChoice = false } = body

    if (!question || !options || options.length < 2) {
      return NextResponse.json(
        { success: false, error: 'Question and at least 2 options are required' },
        { status: 400 }
      )
    }

    const poll = await prisma.poll.create({
      data: {
        question,
        options,
        multipleChoice,
        endsAt: endsAt ? new Date(endsAt) : null,
        userId: session.user.id,
        movieId: movieId || null,
        tvShowId: tvShowId || null
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true
          }
        },
        votes: {
          select: {
            optionIndex: true,
            userId: true
          }
        }
      }
    })

    // Award points for creating poll
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        points: { increment: 15 }
      }
    })

    // Check for badge eligibility
    const newBadges = await awardBadgeForAction(session.user.id, 'poll')

    return NextResponse.json({
      success: true,
      data: poll,
      newBadges
    })

  } catch (error) {
    console.error('Error creating poll:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create poll' },
      { status: 500 }
    )
  }
}