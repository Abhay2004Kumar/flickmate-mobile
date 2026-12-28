import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { checkAndAwardBadges } from '@/lib/badges'

export async function POST() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const newBadges = await checkAndAwardBadges(session.user.id)

    return NextResponse.json({
      success: true,
      data: {
        newBadges: newBadges || [],
        count: newBadges?.length || 0
      }
    })

  } catch (error) {
    console.error('Error checking badges:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to check badges' },
      { status: 500 }
    )
  }
}