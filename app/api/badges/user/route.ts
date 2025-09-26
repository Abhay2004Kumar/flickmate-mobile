import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userBadges = await prisma.userBadge.findMany({
      where: {
        userId: session.user.id
      },
      include: {
        badge: {
          select: {
            id: true,
            name: true,
            description: true,
            icon: true,
            color: true,
            category: true
          }
        }
      },
      orderBy: {
        earnedAt: 'desc'
      }
    })

    return NextResponse.json({
      success: true,
      data: userBadges
    })

  } catch (error) {
    console.error('Error fetching user badges:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch user badges' },
      { status: 500 }
    )
  }
}