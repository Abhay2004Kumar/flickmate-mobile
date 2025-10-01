import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Get community statistics
    const [
      discussionsCount,
      activePollsCount,
      membersCount,
      badgesEarnedCount,
      totalPollsCount,
      quizzesCount
    ] = await Promise.all([
      // Total discussions
      prisma.discussion.count(),
      
      // Active polls (no end date or end date in future)
      prisma.poll.count({
        where: {
          OR: [
            { endsAt: null },
            { endsAt: { gt: new Date() } }
          ]
        }
      }),
      
      // Total registered users
      prisma.user.count(),
      
      // Total badges earned by all users
      prisma.userBadge.count(),
      
      // Total polls created
      prisma.poll.count(),
      
      // Total quizzes created
      prisma.quiz.count()
    ])

    return NextResponse.json({
      success: true,
      data: {
        discussions: discussionsCount,
        activePolls: activePollsCount,
        totalPolls: totalPollsCount,
        quizzes: quizzesCount,
        members: membersCount,
        badgesEarned: badgesEarnedCount
      }
    })

  } catch (error) {
    console.error('Error fetching community stats:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch community stats' },
      { status: 500 }
    )
  }
}