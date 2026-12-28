import { prisma } from '@/lib/prisma'
import { checkAndAwardBadges } from '@/lib/badges'

export interface PointsUpdateResult {
  newTotal: number
  pointsAdded: number
  newBadges?: string[]
}

export async function updateUserPoints(
  userId: string, 
  pointsToAdd: number,
  source: 'quiz' | 'review' | 'discussion' | 'poll' | 'rating' | 'other' = 'other'
): Promise<PointsUpdateResult> {
  try {
    // Update user points
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        points: {
          increment: pointsToAdd
        }
      },
      select: { points: true }
    })

    // Check for new badges
    let newBadges: string[] = []
    try {
      newBadges = await checkAndAwardBadges(userId) || []
    } catch (badgeError) {
      console.error('Error checking badges after points update:', badgeError)
    }

    // Log points earning for analytics (optional)
    await logPointsActivity(userId, pointsToAdd, source)

    return {
      newTotal: updatedUser.points,
      pointsAdded: pointsToAdd,
      newBadges
    }

  } catch (error) {
    console.error('Error updating user points:', error)
    throw error
  }
}

async function logPointsActivity(
  userId: string, 
  points: number, 
  source: string
): Promise<void> {
  try {
    // Log points activity for debugging/analytics
    console.log(`Points activity: User ${userId} earned ${points} points from ${source}`)
    
    // This could be expanded to track detailed points history
    // For now, we'll just update the user's lastActive timestamp
    await prisma.user.update({
      where: { id: userId },
      data: { lastActive: new Date() }
    })
  } catch (error) {
    console.error('Error logging points activity:', error)
    // Don't throw error for logging failures
  }
}

export async function getUserPointsBreakdown(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        points: true,
        level: true,
        quizAttempts: {
          select: {
            score: true,
            maxScore: true,
            createdAt: true
          }
        },
        reviews: {
          select: { createdAt: true }
        },
        ratings: {
          select: { createdAt: true }
        },
        discussions: {
          select: { createdAt: true }
        },
        polls: {
          select: { createdAt: true }
        }
      }
    })

    if (!user) return null

    // Calculate points from different sources
    const quizPoints = user.quizAttempts.reduce((total, attempt) => {
      const basePoints = attempt.score * 10
      const perfectBonus = attempt.score === attempt.maxScore ? 50 : 0
      return total + basePoints + perfectBonus
    }, 0)

    // Estimated points from other activities (these might have different point values)
    const reviewPoints = user.reviews.length * 25 // Estimated
    const ratingPoints = user.ratings.length * 5  // Estimated
    const discussionPoints = user.discussions.length * 15 // Estimated
    const pollPoints = user.polls.length * 20 // Estimated

    return {
      totalPoints: user.points,
      level: user.level,
      breakdown: {
        quizzes: quizPoints,
        reviews: reviewPoints,
        ratings: ratingPoints,
        discussions: discussionPoints,
        polls: pollPoints,
        other: Math.max(0, user.points - (quizPoints + reviewPoints + ratingPoints + discussionPoints + pollPoints))
      },
      statistics: {
        totalQuizzes: user.quizAttempts.length,
        perfectQuizzes: user.quizAttempts.filter(a => a.score === a.maxScore).length,
        totalReviews: user.reviews.length,
        totalRatings: user.ratings.length,
        totalDiscussions: user.discussions.length,
        totalPolls: user.polls.length
      }
    }

  } catch (error) {
    console.error('Error getting user points breakdown:', error)
    return null
  }
}