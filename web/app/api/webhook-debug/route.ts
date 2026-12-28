import { NextRequest, NextResponse } from 'next/server'

/**
 * Debug webhook events
 * GET /api/webhook-debug - show recent webhook events
 */
export async function GET() {
  // In a real app, you'd store this in a database
  // For now, we'll just return info about the webhook configuration
  
  return NextResponse.json({
    webhook_endpoint: '/api/payments/webhook',
    stripe_webhook_secret: process.env.STRIPE_WEBHOOK_SECRET ? 'configured' : 'missing',
    test_url: 'Use Stripe CLI: stripe listen --forward-to localhost:3000/api/payments/webhook',
    debug_tip: 'Check server logs for webhook processing details',
    timestamp: new Date().toISOString()
  })
}

/**
 * Test webhook processing with mock data
 * POST /api/webhook-debug
 */
export async function POST(request: NextRequest) {
  try {
    const { email = 'test@example.com', name = 'Test User', amount = 100 } = await request.json()
    
    console.log('🧪 Testing webhook with mock donation data...')
    
    // Import and test the email processing directly
    const { addSimpleEmailJob } = await import('@/lib/simple-email-queue')
    
    const emailData = {
      donorName: name,
      donorEmail: email,
      amount: amount,
      transactionId: `test_debug_${Date.now()}`,
      timestamp: new Date().toISOString()
    }
    
    console.log('📧 Testing email queue with data:', emailData)
    
    const queued = await addSimpleEmailJob(emailData)
    
    return NextResponse.json({
      success: queued,
      message: queued ? 'Mock donation email queued successfully' : 'Failed to queue email',
      emailData,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('❌ Webhook debug error:', error)
    return NextResponse.json({
      error: 'Debug test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}