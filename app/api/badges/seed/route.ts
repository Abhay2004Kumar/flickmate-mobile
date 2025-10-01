import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BadgeCategory } from '@prisma/client'

const defaultBadges = [
  {
    name: 'First Review',
    description: 'Write your first movie or TV show review',
    icon: '📝',
    color: 'bg-blue-500',
    category: BadgeCategory.REVIEWER,
    requirement: { reviews: 1 }
  },
  {
    name: 'Movie Critic',
    description: 'Write 10 movie reviews',
    icon: '🎬',
    color: 'bg-purple-500',
    category: BadgeCategory.REVIEWER,
    requirement: { reviews: 10 }
  },
  {
    name: 'TV Enthusiast',
    description: 'Write 10 TV show reviews',
    icon: '📺',
    color: 'bg-indigo-500',
    category: BadgeCategory.REVIEWER,
    requirement: { tvReviews: 10 }
  },
  {
    name: 'Social Butterfly',
    description: 'Start 5 discussions',
    icon: '🦋',
    color: 'bg-pink-500',
    category: BadgeCategory.SOCIAL,
    requirement: { discussions: 5 }
  },
  {
    name: 'Poll Master',
    description: 'Create 10 polls',
    icon: '📊',
    color: 'bg-green-500',
    category: BadgeCategory.SOCIAL,
    requirement: { polls: 10 }
  },
  {
    name: 'Explorer',
    description: 'Rate 50 different movies or shows',
    icon: '🗺️',
    color: 'bg-yellow-500',
    category: BadgeCategory.DISCOVERY,
    requirement: { ratings: 50 }
  },
  {
    name: 'Completionist',
    description: 'Add 100 items to your watchlist',
    icon: '✅',
    color: 'bg-emerald-500',
    category: BadgeCategory.DISCOVERY,
    requirement: { watchlist: 100 }
  },
  {
    name: '7 Day Streak',
    description: 'Stay active for 7 consecutive days',
    icon: '🔥',
    color: 'bg-orange-500',
    category: BadgeCategory.STREAK,
    requirement: { streak: 7 }
  },
  {
    name: '30 Day Streak',
    description: 'Stay active for 30 consecutive days',
    icon: '🏆',
    color: 'bg-red-500',
    category: BadgeCategory.STREAK,
    requirement: { streak: 30 }
  },
  {
    name: 'Beta Tester',
    description: 'One of the first users of FlickMate',
    icon: '🚀',
    color: 'bg-cyan-500',
    category: BadgeCategory.SPECIAL,
    requirement: { special: 'beta' }
  },
  {
    name: 'Community Leader',
    description: 'Reach the top 10 on the leaderboard',
    icon: '👑',
    color: 'bg-amber-500',
    category: BadgeCategory.SPECIAL,
    requirement: { leaderboard: 10 }
  },
  {
    name: 'Genre Expert',
    description: 'Rate movies from 10 different genres',
    icon: '🎭',
    color: 'bg-violet-500',
    category: BadgeCategory.DISCOVERY,
    requirement: { genres: 10 }
  },
  // Point-based badges
  {
    name: 'Rising Star',
    description: 'Earn 100 points',
    icon: '⭐',
    color: 'bg-yellow-400',
    category: BadgeCategory.SPECIAL,
    requirement: { points: 100 }
  },
  {
    name: 'Point Collector',
    description: 'Earn 500 points',
    icon: '💫',
    color: 'bg-blue-400',
    category: BadgeCategory.SPECIAL,
    requirement: { points: 500 }
  },
  {
    name: 'Quiz Master',
    description: 'Earn 1000 points',
    icon: '🧠',
    color: 'bg-purple-400',
    category: BadgeCategory.SPECIAL,
    requirement: { points: 1000 }
  },
  {
    name: 'Knowledge Guru',
    description: 'Earn 2500 points',
    icon: '🎓',
    color: 'bg-indigo-400',
    category: BadgeCategory.SPECIAL,
    requirement: { points: 2500 }
  },
  {
    name: 'Leaderboard Legend',
    description: 'Earn 5000 points',
    icon: '🏅',
    color: 'bg-gold-400',
    category: BadgeCategory.SPECIAL,
    requirement: { points: 5000 }
  },
  {
    name: 'Elite Member',
    description: 'Earn 10000 points',
    icon: '💎',
    color: 'bg-cyan-400',
    category: BadgeCategory.SPECIAL,
    requirement: { points: 10000 }
  },
  // Quiz-specific badges
  {
    name: 'Quiz Creator',
    description: 'Create your first AI quiz',
    icon: '🎯',
    color: 'bg-green-400',
    category: BadgeCategory.SOCIAL,
    requirement: { quizzes: 1 }
  },
  {
    name: 'Quiz Champion',
    description: 'Score 100% on 5 different quizzes',
    icon: '🏆',
    color: 'bg-red-400',
    category: BadgeCategory.SPECIAL,
    requirement: { perfectQuizzes: 5 }
  },
  {
    name: 'Trivia Expert',
    description: 'Complete 25 quizzes',
    icon: '🤓',
    color: 'bg-orange-400',
    category: BadgeCategory.DISCOVERY,
    requirement: { quizAttempts: 25 }
  }
]

export async function POST() {
  try {
    // Check if badges already exist
    const existingBadgesCount = await prisma.badge.count()
    
    if (existingBadgesCount > 0) {
      return NextResponse.json({
        success: false,
        error: 'Badges already seeded'
      })
    }

    // Create badges
    const badges = await Promise.all(
      defaultBadges.map(badge => 
        prisma.badge.create({
          data: badge
        })
      )
    )

    return NextResponse.json({
      success: true,
      message: `Created ${badges.length} badges`,
      data: badges
    })

  } catch (error) {
    console.error('Error seeding badges:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to seed badges' },
      { status: 500 }
    )
  }
}