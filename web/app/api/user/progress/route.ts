import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getUserPointsBreakdown } from '@/lib/points'
import { prisma } from '@/lib/prisma'
import { BadgeRequirement } from '@/lib/badges'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // First, check and award any missing badges
    try {
      const { checkAndAwardBadges } = await import('@/lib/badges')
      await checkAndAwardBadges(session.user.id)
    } catch (badgeError) {
      console.error('Badge check error in progress API:', badgeError)
    }

    // Get points breakdown
    const pointsData = await getUserPointsBreakdown(session.user.id)
    
    if (!pointsData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get user's badges
    const userBadges = await prisma.userBadge.findMany({
      where: { userId: session.user.id },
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
      orderBy: { earnedAt: 'desc' }
    })

    // Get available badges for progress tracking
    const allBadges = await prisma.badge.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        icon: true,
        color: true,
        category: true,
        requirement: true
      }
    })

    // Calculate progress towards unearned badges
    const earnedBadgeIds = new Set(userBadges.map(ub => ub.badge.id))
    const badgeProgress = []

    for (const badge of allBadges) {
      if (earnedBadgeIds.has(badge.id)) continue

      const requirement = badge.requirement as BadgeRequirement
      let progress = 0
      let total = 1
      let progressText = ''

      if (requirement.points) {
        progress = pointsData.totalPoints
        total = requirement.points
        progressText = `${progress}/${total} points`
      } else if (requirement.quizAttempts) {
        progress = pointsData.statistics.totalQuizzes
        total = requirement.quizAttempts
        progressText = `${progress}/${total} quizzes completed`
      } else if (requirement.perfectQuizzes) {
        progress = pointsData.statistics.perfectQuizzes
        total = requirement.perfectQuizzes
        progressText = `${progress}/${total} perfect scores`
      } else if (requirement.reviews) {
        progress = pointsData.statistics.totalReviews
        total = requirement.reviews
        progressText = `${progress}/${total} reviews`
      } else if (requirement.quizzes) {
        progress = 0 // Would need to count created quizzes
        total = requirement.quizzes
        progressText = `${progress}/${total} quizzes created`
      }

      if (progress > 0 || requirement.points) {
        badgeProgress.push({
          badge: {
            id: badge.id,
            name: badge.name,
            description: badge.description,
            icon: badge.icon,
            color: badge.color,
            category: badge.category
          },
          progress: Math.min(progress, total),
          total,
          percentage: Math.min(Math.round((progress / total) * 100), 100),
          progressText
        })
      }
    }

    // Sort by progress percentage (closest to completion first)
    badgeProgress.sort((a, b) => b.percentage - a.percentage)

    return NextResponse.json({
      success: true,
      data: {
        points: pointsData,
        badges: {
          earned: userBadges.map(ub => ({
            ...ub.badge,
            earnedAt: ub.earnedAt
          })),
          progress: badgeProgress.slice(0, 10) // Top 10 closest badges
        }
      }
    })

  } catch (error) {
    console.error('Error fetching user progress:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}