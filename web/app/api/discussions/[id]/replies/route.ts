import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const replies = await prisma.reply.findMany({
      where: { 
        discussionId: id,
        parentId: null // Only get top-level replies for now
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
        children: {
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
                likes: true
              }
            }
          },
          orderBy: {
            createdAt: 'asc'
          }
        },
        _count: {
          select: {
            likes: true,
            children: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    return NextResponse.json({
      success: true,
      data: replies
    })

  } catch (error) {
    console.error('Error fetching replies:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch replies' },
      { status: 500 }
    )
  }
}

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
    const body = await request.json()
    const { content, parentId } = body

    if (!content?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Reply content is required' },
        { status: 400 }
      )
    }

    // Check if discussion exists
    const discussion = await prisma.discussion.findUnique({
      where: { id },
      select: { id: true, isLocked: true }
    })

    if (!discussion) {
      return NextResponse.json(
        { success: false, error: 'Discussion not found' },
        { status: 404 }
      )
    }

    if (discussion.isLocked) {
      return NextResponse.json(
        { success: false, error: 'Discussion is locked' },
        { status: 403 }
      )
    }

    // If parentId is provided, check if parent reply exists and belongs to this discussion
    if (parentId) {
      const parentReply = await prisma.reply.findUnique({
        where: { id: parentId },
        select: { id: true, discussionId: true }
      })

      if (!parentReply || parentReply.discussionId !== id) {
        return NextResponse.json(
          { success: false, error: 'Parent reply not found' },
          { status: 400 }
        )
      }
    }

    const reply = await prisma.reply.create({
      data: {
        content: content.trim(),
        userId: session.user.id,
        discussionId: id,
        parentId: parentId || null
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
      data: reply
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating reply:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create reply' },
      { status: 500 }
    )
  }
}