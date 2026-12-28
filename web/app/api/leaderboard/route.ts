import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const timeframe = searchParams.get('timeframe') || 'all' // week, month, all

    const skip = (page - 1) * limit

    // Calculate date filter based on timeframe
    let dateFilter: Date | undefined
    if (timeframe === 'week') {
      dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    } else if (timeframe === 'month') {
      dateFilter = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    }

    // Get users with activity calculations
    const users = await prisma.user.findMany({
      where: dateFilter ? {
        lastActive: {
          gte: dateFilter
        }
      } : {},
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        points: true,
        level: true,
        createdAt: true,
        badges: {
          include: {
            badge: {
              select: {
                name: true,
                icon: true,
                color: true,
                category: true
              }
            }
          },
          take: 5,
          orderBy: {
            earnedAt: 'desc'
          }
        },
        _count: {
          select: {
            reviews: true,
            ratings: true,
            discussions: true,
            replies: true,
            polls: true,
            watchlist: true
          }
        }
      },
      orderBy: [
        { points: 'desc' },
        { createdAt: 'asc' } // Tie-breaker for same points
      ],
      skip,
      take: limit
    })

    // Calculate levels based on points
    const usersWithLevels = users.map((user, index) => {
      const rank = skip + index + 1
      const calculatedLevel = Math.floor(user.points / 1000) + 1 // 1000 points per level
      
      return {
        ...user,
        rank,
        level: calculatedLevel,
        activityScore: user._count.reviews * 50 + 
                      user._count.ratings * 10 + 
                      user._count.discussions * 30 + 
                      user._count.replies * 15 + 
                      user._count.polls * 25
      }
    })

    const total = await prisma.user.count({
      where: dateFilter ? {
        lastActive: {
          gte: dateFilter
        }
      } : {}
    })

    return NextResponse.json({
      success: true,
      data: usersWithLevels,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Error fetching leaderboard:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch leaderboard' },
      { status: 500 }
    )
  }
}