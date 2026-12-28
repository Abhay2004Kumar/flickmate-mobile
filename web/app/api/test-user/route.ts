import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, username, password, name } = body
    
    console.log('Test user creation request:', { email, username, name })
    
    // Test database connection
    await prisma.$connect()
    console.log('Database connected')
    
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })
    
    if (existingUser) {
      return NextResponse.json({
        success: false,
        error: 'User already exists',
        existingUser: {
          id: existingUser.id,
          email: existingUser.email,
          username: existingUser.username,
          name: existingUser.name
        }
      })
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)
    console.log('Password hashed')
    
    // Create user with minimal required fields
    const newUser = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        name: name || null,
      }
    })
    
    console.log('User created:', newUser.id)
    
    return NextResponse.json({
      success: true,
      message: 'Test user created successfully',
      user: {
        id: newUser.id,
        email: newUser.email,
        username: newUser.username,
        name: newUser.name,
        createdAt: newUser.createdAt
      }
    })
    
  } catch (error) {
    console.error('Test user creation failed:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to create test user',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}