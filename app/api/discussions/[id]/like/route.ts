import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params

    // Check if discussion exists
    const discussion = await prisma.discussion.findUnique({
      where: { id },
      select: { id: true }
    })

    if (!discussion) {
      return NextResponse.json(
        { success: false, error: 'Discussion not found' },
        { status: 404 }
      )
    }

    // Check if user already liked this discussion
    const existingLike = await prisma.discussionLike.findUnique({
      where: {
        userId_discussionId: {
          userId: session.user.id,
          discussionId: id
        }
      }
    })

    if (existingLike) {
      // Unlike - remove the like
      await prisma.discussionLike.delete({
        where: { id: existingLike.id }
      })

      // Get updated like count
      const likeCount = await prisma.discussionLike.count({
        where: { discussionId: id }
      })

      return NextResponse.json({
        success: true,
        data: {
          liked: false,
          likeCount
        }
      })
    } else {
      // Like - add the like
      await prisma.discussionLike.create({
        data: {
          userId: session.user.id,
          discussionId: id
        }
      })

      // Get updated like count
      const likeCount = await prisma.discussionLike.count({
        where: { discussionId: id }
      })

      return NextResponse.json({
        success: true,
        data: {
          liked: true,
          likeCount
        }
      })
    }

  } catch (error) {
    console.error('Error toggling discussion like:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to toggle like' },
      { status: 500 }
    )
  }
}