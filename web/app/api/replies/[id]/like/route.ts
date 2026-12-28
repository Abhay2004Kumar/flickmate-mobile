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

    // Check if reply exists
    const reply = await prisma.reply.findUnique({
      where: { id },
      select: { id: true }
    })

    if (!reply) {
      return NextResponse.json(
        { success: false, error: 'Reply not found' },
        { status: 404 }
      )
    }

    // Check if user already liked this reply
    const existingLike = await prisma.replyLike.findUnique({
      where: {
        userId_replyId: {
          userId: session.user.id,
          replyId: id
        }
      }
    })

    if (existingLike) {
      // Unlike - remove the like
      await prisma.replyLike.delete({
        where: { id: existingLike.id }
      })

      // Get updated like count
      const likeCount = await prisma.replyLike.count({
        where: { replyId: id }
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
      await prisma.replyLike.create({
        data: {
          userId: session.user.id,
          replyId: id
        }
      })

      // Get updated like count
      const likeCount = await prisma.replyLike.count({
        where: { replyId: id }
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
    console.error('Error toggling reply like:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to toggle like' },
      { status: 500 }
    )
  }
}