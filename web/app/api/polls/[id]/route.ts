import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const poll = await prisma.poll.findUnique({
      where: { id },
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
      }
    })

    if (!poll) {
      return NextResponse.json(
        { success: false, error: 'Poll not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: poll
    })

  } catch (error) {
    console.error('Error fetching poll:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch poll' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params

    // Check if poll exists and user owns it
    const poll = await prisma.poll.findUnique({
      where: { id },
      select: { id: true, userId: true, question: true }
    })

    if (!poll) {
      return NextResponse.json(
        { success: false, error: 'Poll not found' },
        { status: 404 }
      )
    }

    // Check if user owns the poll
    if (poll.userId !== session.user.id) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to delete this poll' },
        { status: 403 }
      )
    }

    // Delete poll votes first (foreign key constraint)
    await prisma.pollVote.deleteMany({
      where: { pollId: id }
    })

    // Delete the poll
    await prisma.poll.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Poll deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting poll:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete poll' },
      { status: 500 }
    )
  }
}

