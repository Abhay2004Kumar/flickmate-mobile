import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const badges = await prisma.badge.findMany({
      include: {
        _count: {
          select: {
            userBadges: true
          }
        }
      },
      orderBy: {
        category: 'asc'
      }
    })

    return NextResponse.json({
      success: true,
      data: badges
    })

  } catch (error) {
    console.error('Error fetching badges:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch badges' },
      { status: 500 }
    )
  }
}