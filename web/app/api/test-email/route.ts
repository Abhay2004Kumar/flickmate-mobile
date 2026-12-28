import { NextRequest, NextResponse } from 'next/server'
import { sendTestEmail, DonationEmailData } from '@/lib/email-service'
import { addSimpleEmailJob } from '@/lib/simple-email-queue'

/**
 * Test email endpoint
 * POST /api/test-email
 */
export async function POST(request: NextRequest) {
  try {
    const { email, method = 'queue' } = await request.json()
    
    if (!email) {
      return NextResponse.json({
        error: 'Email address is required'
      }, { status: 400 })
    }

    console.log(`📧 Testing email to: ${email} via ${method}`)

    const testData: DonationEmailData = {
      donorName: 'Test User',
      donorEmail: email,
      amount: 100,
      transactionId: `test_${Date.now()}`,
      timestamp: new Date().toISOString()
    }

    if (method === 'direct') {
      // Test direct email sending
      const success = await sendTestEmail(email)
      
      return NextResponse.json({
        success,
        method: 'direct',
        message: success ? 'Test email sent directly' : 'Failed to send email directly',
        timestamp: new Date().toISOString()
      })
    } else {
      // Test via queue
      const queued = await addSimpleEmailJob(testData)
      
      return NextResponse.json({
        success: queued,
        method: 'queue',
        message: queued ? 'Email job added to queue' : 'Failed to add to queue',
        timestamp: new Date().toISOString()
      })
    }
    
  } catch (error) {
    console.error('❌ Test email error:', error)
    return NextResponse.json({
      error: 'Failed to send test email',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}