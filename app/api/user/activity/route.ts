import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // TODO: Replace with actual database query
    // For now, return mock activity data
    const activityData = [
      {
        id: '1',
        type: 'watched',
        title: 'The Dark Knight',
        poster_path: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
        media_type: 'movie',
        timestamp: '2024-12-20T10:30:00Z',
        rating: 9
      },
      {
        id: '2',
        type: 'added_to_watchlist',
        title: 'Stranger Things',
        poster_path: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
        media_type: 'tv',
        timestamp: '2024-12-19T15:20:00Z'
      },
      {
        id: '3',
        type: 'rated',
        title: 'Inception',
        poster_path: '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
        media_type: 'movie',
        timestamp: '2024-12-18T20:45:00Z',
        rating: 8
      }
    ]

    return NextResponse.json({
      success: true,
      data: activityData
    })
  } catch (error) {
    console.error('Activity fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch activity' },
      { status: 500 }
    )
  }
}