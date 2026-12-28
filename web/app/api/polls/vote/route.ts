import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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
    const { pollId, optionIndex } = body

    if (!pollId || optionIndex === undefined) {
      return NextResponse.json(
        { success: false, error: 'Poll ID and option index are required' },
        { status: 400 }
      )
    }

    // Check if poll exists and is still active
    const poll = await prisma.poll.findUnique({
      where: { id: pollId }
    })

    if (!poll) {
      return NextResponse.json(
        { success: false, error: 'Poll not found' },
        { status: 404 }
      )
    }

    if (poll.endsAt && poll.endsAt < new Date()) {
      return NextResponse.json(
        { success: false, error: 'Poll has ended' },
        { status: 400 }
      )
    }

    // Check if user already voted (for single choice polls)
    if (!poll.multipleChoice) {
      const existingVote = await prisma.pollVote.findFirst({
        where: {
          userId: session.user.id,
          pollId: pollId
        }
      })

      if (existingVote) {
        return NextResponse.json(
          { success: false, error: 'You have already voted on this poll' },
          { status: 400 }
        )
      }
    }

    // Create the vote
    const vote = await prisma.pollVote.create({
      data: {
        userId: session.user.id,
        pollId: pollId,
        optionIndex: optionIndex
      }
    })

    // Award points for voting
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        points: { increment: 5 }
      }
    })

    return NextResponse.json({
      success: true,
      data: vote
    })

  } catch (error) {
    console.error('Error voting on poll:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to vote on poll' },
      { status: 500 }
    )
  }
}