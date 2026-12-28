import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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

    // Check if reply exists and user owns it
    const reply = await prisma.reply.findUnique({
      where: { id },
      select: { id: true, userId: true, content: true }
    })

    if (!reply) {
      return NextResponse.json(
        { success: false, error: 'Reply not found' },
        { status: 404 }
      )
    }

    // Check if user owns the reply
    if (reply.userId !== session.user.id) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to delete this reply' },
        { status: 403 }
      )
    }

    // Delete reply likes first (foreign key constraint)
    await prisma.replyLike.deleteMany({
      where: { replyId: id }
    })

    // Delete child replies recursively
    await prisma.reply.deleteMany({
      where: { parentId: id }
    })

    // Delete the reply
    await prisma.reply.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Reply deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting reply:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete reply' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params
    const body = await request.json()
    const { content } = body

    if (!content?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Reply content is required' },
        { status: 400 }
      )
    }

    // Check if reply exists and user owns it
    const reply = await prisma.reply.findUnique({
      where: { id },
      select: { id: true, userId: true }
    })

    if (!reply) {
      return NextResponse.json(
        { success: false, error: 'Reply not found' },
        { status: 404 }
      )
    }

    // Check if user owns the reply
    if (reply.userId !== session.user.id) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to edit this reply' },
        { status: 403 }
      )
    }

    // Update the reply
    const updatedReply = await prisma.reply.update({
      where: { id },
      data: {
        content: content.trim()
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
        _count: {
          select: {
            likes: true,
            children: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedReply
    })

  } catch (error) {
    console.error('Error updating reply:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update reply' },
      { status: 500 }
    )
  }
}