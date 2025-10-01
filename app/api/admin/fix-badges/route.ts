import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndAwardBadges } from '@/lib/badges'

export async function POST(request: NextRequest) {
  try {
    // This is an admin endpoint to fix badge issues
    // In production, you'd want proper authentication here
    
    const body = await request.json()
    const { userId } = body

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }

    // Check and award badges for the specified user
    const newBadges = await checkAndAwardBadges(userId)

    // Get user's current stats for debugging
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        points: true,
        badges: {
          include: {
            badge: {
              select: { name: true, icon: true }
            }
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: `Badge check completed for user ${userId}`,
      data: {
        newBadgesAwarded: newBadges || [],
        userPoints: user?.points || 0,
        totalBadges: user?.badges.length || 0,
        currentBadges: user?.badges.map(ub => ub.badge.name) || []
      }
    })

  } catch (error) {
    console.error('Manual badge fix error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}