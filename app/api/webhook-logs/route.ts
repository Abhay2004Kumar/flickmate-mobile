import { NextRequest, NextResponse } from 'next/server'

/**
 * Simple webhook logger to see if any webhooks are received
 * GET /api/webhook-logs - show recent webhook activity
 */
export async function GET() {
  // Return webhook status and debugging info
  return NextResponse.json({
    message: "Check server console logs for webhook activity",
    webhook_endpoint: "/api/payments/webhook",
    stripe_webhook_secret_configured: !!process.env.STRIPE_WEBHOOK_SECRET,
    local_development_note: "For local development, you need Stripe CLI to forward webhooks",
    stripe_cli_command: "stripe listen --forward-to localhost:3000/api/payments/webhook",
    alternative_test: "Use /api/test-donation for testing without real webhooks",
    timestamp: new Date().toISOString()
  })
}

/**
 * Log all incoming requests to see webhook activity
 * This will help debug if webhooks are being received
 */
export async function POST(request: NextRequest) {
  console.log('🕸️ WEBHOOK LOGGER: Received POST request')
  console.log('🕸️ URL:', request.url)
  console.log('🕸️ Method:', request.method)
  console.log('🕸️ Headers:', Object.fromEntries(request.headers.entries()))
  
  try {
    const body = await request.text()
    console.log('🕸️ Body length:', body.length)
    console.log('🕸️ Body preview:', body.substring(0, 200) + '...')
  } catch (error) {
    console.log('🕸️ Error reading body:', error)
  }
  
  return NextResponse.json({ 
    logged: true, 
    timestamp: new Date().toISOString(),
    message: "Request logged to console"
  })
}