import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)

    const discussion = await prisma.discussion.findUnique({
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
        _count: {
          select: {
            replies: true,
            likes: true
          }
        }
      }
    })

    if (!discussion) {
      return NextResponse.json(
        { success: false, error: 'Discussion not found' },
        { status: 404 }
      )
    }

    // Check if current user has liked this discussion
    let isLikedByUser = false
    if (session?.user?.id) {
      const userLike = await prisma.discussionLike.findUnique({
        where: {
          userId_discussionId: {
            userId: session.user.id,
            discussionId: id
          }
        }
      })
      isLikedByUser = !!userLike
    }

    return NextResponse.json({
      success: true,
      data: {
        ...discussion,
        isLikedByUser
      }
    })

  } catch (error) {
    console.error('Error fetching discussion:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch discussion' },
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

    // Check if discussion exists and user owns it
    const discussion = await prisma.discussion.findUnique({
      where: { id },
      select: { id: true, userId: true, title: true }
    })

    if (!discussion) {
      return NextResponse.json(
        { success: false, error: 'Discussion not found' },
        { status: 404 }
      )
    }

    // Check if user owns the discussion or is an admin
    if (discussion.userId !== session.user.id) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to delete this discussion' },
        { status: 403 }
      )
    }

    // Delete the discussion
    await prisma.discussion.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Discussion deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting discussion:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete discussion' },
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
    const { title, content, isPinned } = body

    // Check if discussion exists and user owns it
    const discussion = await prisma.discussion.findUnique({
      where: { id },
      select: { id: true, userId: true }
    })

    if (!discussion) {
      return NextResponse.json(
        { success: false, error: 'Discussion not found' },
        { status: 404 }
      )
    }

    // Check if user owns the discussion
    if (discussion.userId !== session.user.id) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to edit this discussion' },
        { status: 403 }
      )
    }

    // Update the discussion
    const updatedDiscussion = await prisma.discussion.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(content && { content }),
        ...(isPinned !== undefined && { isPinned })
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedDiscussion
    })

  } catch (error) {
    console.error('Error updating discussion:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update discussion' },
      { status: 500 }
    )
  }
}