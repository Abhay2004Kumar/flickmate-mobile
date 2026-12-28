import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST() {
  try {
    // Create some sample discussions
    const sampleDiscussions = [
      {
        title: 'What\'s the best movie of 2024?',
        content: 'I\'ve been watching a lot of new releases this year and I\'m curious about everyone\'s favorites. Personally, I think Dune: Part Two was incredible!',
        isPinned: true
      },
      {
        title: 'Underrated TV shows you should watch',
        content: 'Let\'s share some hidden gems that deserve more attention. I just finished watching Severance and it blew my mind.',
        isPinned: false
      },
      {
        title: 'Marvel vs DC - The eternal debate',
        content: 'With all the recent superhero content, what\'s your take on the Marvel vs DC debate? Which universe do you prefer and why?',
        isPinned: false
      }
    ]

    // Create sample polls
    const samplePolls = [
      {
        question: 'Which streaming service has the best original content?',
        options: ['Netflix', 'Disney+', 'HBO Max', 'Amazon Prime', 'Apple TV+'],
        multipleChoice: false,
        endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
      },
      {
        question: 'What genres do you enjoy most? (Select all that apply)',
        options: ['Action', 'Comedy', 'Drama', 'Horror', 'Sci-Fi', 'Romance'],
        multipleChoice: true,
        endsAt: null
      }
    ]

    // Get first user (or create a demo user)
    let demoUser = await prisma.user.findFirst()

    if (!demoUser) {
      demoUser = await prisma.user.create({
        data: {
          email: 'demo@flickmate.com',
          name: 'Demo User',
          username: 'demouser',
          points: 100,
          level: 2
        }
      })
    }

    // Create discussions
    const createdDiscussions = []
    for (const discussion of sampleDiscussions) {
      const created = await prisma.discussion.create({
        data: {
          ...discussion,
          userId: demoUser.id
        }
      })
      createdDiscussions.push(created)
    }

    // Create polls
    const createdPolls = []
    for (const poll of samplePolls) {
      const created = await prisma.poll.create({
        data: {
          ...poll,
          userId: demoUser.id
        }
      })
      createdPolls.push(created)
    }

    return NextResponse.json({
      success: true,
      message: 'Sample community data created successfully',
      data: {
        discussions: createdDiscussions.length,
        polls: createdPolls.length,
        user: demoUser.username
      }
    })

  } catch (error) {
    console.error('Error creating sample data:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create sample data' },
      { status: 500 }
    )
  }
}