import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    // Test basic database connection
    await prisma.$connect()
    console.log('Database connected successfully')
    
    // Test a simple query
    const userCount = await prisma.user.count()
    console.log('Total users in database:', userCount)
    
    // Test user creation (dry run)
    const testEmail = `test-${Date.now()}@example.com`
    
    return NextResponse.json({
      success: true,
      message: 'Database connection successful',
      stats: {
        totalUsers: userCount,
        testEmail,
        databaseUrl: process.env.DATABASE_URL ? 'Set' : 'Not set',
        prismaConnected: true
      }
    })
    
  } catch (error) {
    console.error('Database test failed:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Database connection failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      databaseUrl: process.env.DATABASE_URL ? 'Set' : 'Not set'
    }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}