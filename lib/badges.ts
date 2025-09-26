import { prisma } from '@/lib/prisma'
import { BadgeCategory } from '@prisma/client'

export interface BadgeRequirement {
  reviews?: number
  tvReviews?: number
  movieReviews?: number
  discussions?: number
  polls?: number
  ratings?: number
  watchlist?: number
  streak?: number
  leaderboard?: number
  genres?: number
  special?: string
}

export async function checkAndAwardBadges(userId: string) {
  try {
    // Get user's current stats
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        reviews: true,
        ratings: true,
        watchlist: true,
        badges: {
          include: {
            badge: true
          }
        },
        polls: true,
        discussions: true
      }
    })

    if (!user) return

    // Get all available badges
    const availableBadges = await prisma.badge.findMany()

    // Get badges user already has
    const earnedBadgeIds = new Set(user.badges.map(ub => ub.badge.id))

    const newBadges: string[] = []

    for (const badge of availableBadges) {
      // Skip if user already has this badge
      if (earnedBadgeIds.has(badge.id)) continue

      const requirement = badge.requirement as BadgeRequirement
      let shouldAward = false

      // Check review-based badges
      if (requirement.reviews && user.reviews.length >= requirement.reviews) {
        shouldAward = true
      }

      // Check movie reviews specifically
      if (requirement.movieReviews) {
        const movieReviews = user.reviews.filter(r => r.movieId !== null)
        if (movieReviews.length >= requirement.movieReviews) {
          shouldAward = true
        }
      }

      // Check TV reviews specifically
      if (requirement.tvReviews) {
        const tvReviews = user.reviews.filter(r => r.tvShowId !== null)
        if (tvReviews.length >= requirement.tvReviews) {
          shouldAward = true
        }
      }

      // Check discussions
      if (requirement.discussions && user.discussions.length >= requirement.discussions) {
        shouldAward = true
      }

      // Check polls
      if (requirement.polls && user.polls.length >= requirement.polls) {
        shouldAward = true
      }

      // Check ratings
      if (requirement.ratings && user.ratings.length >= requirement.ratings) {
        shouldAward = true
      }

      // Check watchlist
      if (requirement.watchlist && user.watchlist.length >= requirement.watchlist) {
        shouldAward = true
      }

      // Check streak
      if (requirement.streak && user.streak >= requirement.streak) {
        shouldAward = true
      }

      // Check leaderboard position (would need to be calculated)
      if (requirement.leaderboard) {
        const userRank = await getUserLeaderboardRank(userId)
        if (userRank <= requirement.leaderboard) {
          shouldAward = true
        }
      }

      // Check genre diversity
      if (requirement.genres) {
        const genreCount = await getUniqueGenresRated(userId)
        if (genreCount >= requirement.genres) {
          shouldAward = true
        }
      }

      // Special badges (like beta tester)
      if (requirement.special) {
        // Implement special badge logic based on specific criteria
        if (requirement.special === 'beta') {
          // Award to early users
          const userCreatedAt = new Date(user.createdAt)
          const betaCutoff = new Date('2024-01-01') // Adjust as needed
          if (userCreatedAt < betaCutoff) {
            shouldAward = true
          }
        }
      }

      // Award the badge
      if (shouldAward) {
        await prisma.userBadge.create({
          data: {
            userId,
            badgeId: badge.id
          }
        })
        newBadges.push(badge.name)

        // Award points for earning badge
        await prisma.user.update({
          where: { id: userId },
          data: {
            points: { increment: getBadgePoints(badge.category) }
          }
        })
      }
    }

    return newBadges
  } catch (error) {
    console.error('Error checking badges:', error)
    return []
  }
}

async function getUserLeaderboardRank(userId: string): Promise<number> {
  const users = await prisma.user.findMany({
    select: { id: true, points: true },
    orderBy: { points: 'desc' }
  })

  const userIndex = users.findIndex(u => u.id === userId)
  return userIndex + 1 // 1-indexed rank
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function getUniqueGenresRated(_userId: string): Promise<number> {
  // This would need to be implemented based on how you track genres
  // For now, return a placeholder
  return 0
}

function getBadgePoints(category: BadgeCategory): number {
  switch (category) {
    case 'REVIEWER': return 25
    case 'SOCIAL': return 20
    case 'DISCOVERY': return 15
    case 'STREAK': return 30
    case 'SPECIAL': return 50
    default: return 10
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function awardBadgeForAction(userId: string, _action: 'review' | 'discussion' | 'poll' | 'rating') {
  // Check and award badges immediately after specific actions
  const newBadges = await checkAndAwardBadges(userId)
  
  if (newBadges && newBadges.length > 0) {
    console.log(`User ${userId} earned new badges:`, newBadges)
  }
  
  return newBadges || []
}