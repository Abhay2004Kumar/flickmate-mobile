import { prisma } from '@/lib/prisma'

interface BadgeRequirement {
  reviews?: number
  tvReviews?: number
  movieReviews?: number
  discussions?: number
  polls?: number
  ratings?: number
  watchlist?: number
  streak?: number
  genres?: number
  leaderboard?: number
  special?: string
  replies?: number
  likes?: number
  points?: number
  quizzes?: number
  quizAttempts?: number
  perfectQuizzes?: number
}

export async function checkAndAwardBadges(userId: string) {
  try {
    // Get all available badges
    const allBadges = await prisma.badge.findMany()
    
    // Get user's current badges
    const userBadges = await prisma.userBadge.findMany({
      where: { userId },
      select: { badgeId: true }
    })
    
    const earnedBadgeIds = new Set(userBadges.map(ub => ub.badgeId))
    
    // Get user's activity data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        reviews: {
          include: {
            movie: true,
            tvShow: true
          }
        },
        ratings: {
          include: {
            movie: true,
            tvShow: true
          }
        },
        discussions: true,
        replies: true,
        polls: true,
        watchlist: true,
        discussionLikes: true,
        replyLikes: true,
        _count: {
          select: {
            reviews: true,
            ratings: true,
            discussions: true,
            replies: true,
            polls: true,
            watchlist: true,
            discussionLikes: true,
            replyLikes: true
          }
        }
      }
    })
    
    if (!user) return []
    
    // Calculate activity metrics
    const movieReviews = user.reviews.filter(r => r.movieId).length
    const tvReviews = user.reviews.filter(r => r.tvShowId).length
    const totalReviews = user._count.reviews
    const totalDiscussions = user._count.discussions
    const totalPolls = user._count.polls
    const totalRatings = user._count.ratings
    const totalWatchlist = user._count.watchlist
    const totalReplies = user._count.replies
    const totalLikes = user._count.discussionLikes + user._count.replyLikes
    
    // Calculate unique genres from ratings/reviews
    const ratedMovieIds = user.ratings.filter(r => r.movieId).map(r => r.movieId).filter(Boolean) as string[]
    const ratedTvIds = user.ratings.filter(r => r.tvShowId).map(r => r.tvShowId).filter(Boolean) as string[]
    
    const uniqueGenres = new Set<string>()
    
    if (ratedMovieIds.length > 0) {
      const movies = await prisma.movie.findMany({
        where: { id: { in: ratedMovieIds } },
        select: { genreIds: true }
      })
      movies.forEach(movie => {
        movie.genreIds.forEach(genreId => uniqueGenres.add(genreId))
      })
    }
    
    if (ratedTvIds.length > 0) {
      const tvShows = await prisma.tVShow.findMany({
        where: { id: { in: ratedTvIds } },
        select: { genreIds: true }
      })
      tvShows.forEach(show => {
        show.genreIds.forEach(genreId => uniqueGenres.add(genreId))
      })
    }
    
    const uniqueGenreCount = uniqueGenres.size
    
    // Calculate streak (simplified - based on lastActive)
    const daysSinceLastActive = Math.floor(
      (Date.now() - user.lastActive.getTime()) / (1000 * 60 * 60 * 24)
    )
    const currentStreak = daysSinceLastActive <= 1 ? user.streak : 0
    
    // Check leaderboard position (simplified - based on points)
    const usersAbove = await prisma.user.count({
      where: {
        points: { gt: user.points }
      }
    })
    const leaderboardPosition = usersAbove + 1
    
    const userActivity = {
      reviews: totalReviews,
      movieReviews,
      tvReviews,
      discussions: totalDiscussions,
      polls: totalPolls,
      ratings: totalRatings,
      watchlist: totalWatchlist,
      streak: currentStreak,
      genres: uniqueGenreCount,
      leaderboard: leaderboardPosition,
      replies: totalReplies,
      likes: totalLikes
    }
    
    // Check which badges should be awarded
    const newBadges: string[] = []
    
    for (const badge of allBadges) {
      if (earnedBadgeIds.has(badge.id)) continue
      
      const requirement = badge.requirement as BadgeRequirement
      let shouldAward = false
      
      // Check each requirement type
      if (requirement.reviews && userActivity.reviews >= requirement.reviews) {
        shouldAward = true
      } else if (requirement.movieReviews && userActivity.movieReviews >= requirement.movieReviews) {
        shouldAward = true
      } else if (requirement.tvReviews && userActivity.tvReviews >= requirement.tvReviews) {
        shouldAward = true
      } else if (requirement.discussions && userActivity.discussions >= requirement.discussions) {
        shouldAward = true
      } else if (requirement.polls && userActivity.polls >= requirement.polls) {
        shouldAward = true
      } else if (requirement.ratings && userActivity.ratings >= requirement.ratings) {
        shouldAward = true
      } else if (requirement.watchlist && userActivity.watchlist >= requirement.watchlist) {
        shouldAward = true
      } else if (requirement.streak && userActivity.streak >= requirement.streak) {
        shouldAward = true
      } else if (requirement.genres && userActivity.genres >= requirement.genres) {
        shouldAward = true
      } else if (requirement.leaderboard && userActivity.leaderboard <= requirement.leaderboard) {
        shouldAward = true
      } else if (requirement.replies && userActivity.replies >= requirement.replies) {
        shouldAward = true
      } else if (requirement.likes && userActivity.likes >= requirement.likes) {
        shouldAward = true
      } else if (requirement.special === 'beta') {
        // Award to early users (e.g., created account in first month)
        const accountAge = Date.now() - user.createdAt.getTime()
        const thirtyDays = 30 * 24 * 60 * 60 * 1000
        shouldAward = accountAge > thirtyDays
      }
      
      if (shouldAward) {
        newBadges.push(badge.id)
      }
    }
    
    // Award new badges
    if (newBadges.length > 0) {
      for (const badgeId of newBadges) {
        try {
          await prisma.userBadge.create({
            data: {
              userId,
              badgeId
            }
          })
        } catch {
          // Badge already exists, skip
          console.log(`Badge ${badgeId} already awarded to user ${userId}`)
        }
      }
      
      // Update user points for earning badges
      const pointsPerBadge = 100
      await prisma.user.update({
        where: { id: userId },
        data: {
          points: {
            increment: newBadges.length * pointsPerBadge
          }
        }
      })
    }
    
    return newBadges
    
  } catch (error) {
    console.error('Error checking badges:', error)
    return []
  }
}

export async function updateUserActivity(userId: string, activity: {
  type: 'review' | 'rating' | 'discussion' | 'reply' | 'poll' | 'like'
  points?: number
}) {
  try {
    // Update user points and last active
    const pointValues = {
      review: 50,
      rating: 10,
      discussion: 30,
      reply: 15,
      poll: 25,
      like: 5
    }
    
    const points = activity.points || pointValues[activity.type] || 0
    
    await prisma.user.update({
      where: { id: userId },
      data: {
        points: { increment: points },
        lastActive: new Date()
      }
    })
    
    // Check for new badges
    const newBadges = await checkAndAwardBadges(userId)
    
    return { points, newBadges }
    
  } catch (error) {
    console.error('Error updating user activity:', error)
    return { points: 0, newBadges: [] }
  }
}