import { NextResponse } from 'next/server'

export async function POST() {
  try {
    // Create response with cleared cookies
    const response = NextResponse.json({ 
      success: true, 
      message: 'Authentication cookies cleared successfully' 
    })
    
    // List of NextAuth cookie names to clear
    const authCookieNames = [
      'next-auth.session-token',
      '__Secure-next-auth.session-token',
      'next-auth.csrf-token',
      '__Host-next-auth.csrf-token',
      'next-auth.callback-url',
      '__Secure-next-auth.callback-url'
    ]
    
    // Clear all NextAuth cookies by setting them to expire
    authCookieNames.forEach(cookieName => {
      response.cookies.set(cookieName, '', {
        expires: new Date(0),
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      })
    })
    
    return response

    
  } catch (error) {
    console.error('Error clearing auth cookies:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to clear authentication data' },
      { status: 500 }
    )
  }
}