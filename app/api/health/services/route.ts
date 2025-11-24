import { NextRequest, NextResponse } from 'next/server'
import { checkServicesHealth } from '@/lib/startup'

/**
 * Health check endpoint for background services
 * GET /api/health/services
 * 
 * This endpoint allows monitoring of:
 * - RabbitMQ connection status
 * - Email worker status
 * - Overall system health
 * 
 * Useful for:
 * - Monitoring dashboards
 * - Load balancer health checks
 * - DevOps monitoring systems
 */
export async function GET() {
  try {
    const health = await checkServicesHealth()
    
    const status = health.overall ? 200 : 503 // 503 = Service Unavailable
    
    const response = {
      status: health.overall ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        redis: {
          status: health.redis ? 'connected' : 'disconnected',
          healthy: health.redis
        },
        queue: {
          status: health.queue ? 'ready' : 'not ready',
          healthy: health.queue
        },
        emailWorker: {
          status: health.emailWorker ? 'running' : 'stopped',
          healthy: health.emailWorker
        }
      },
      message: health.overall 
        ? 'All background services are running normally'
        : 'One or more background services are not responding'
    }
    
    return NextResponse.json(response, { status })
    
  } catch (error) {
    console.error('❌ Error in health check endpoint:', error)
    
    return NextResponse.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      message: 'Failed to check service health',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * Test email endpoint
 * POST /api/health/services
 * 
 * Body: { "email": "test@example.com" }
 * 
 * This endpoint sends a test email to verify email functionality
 */
export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    
    if (!email || !email.includes('@')) {
      return NextResponse.json({
        error: 'Valid email address required'
      }, { status: 400 })
    }
    
    // Import email service
    const { sendTestEmail } = await import('@/lib/email-service')
    
    // Send test email
    const success = await sendTestEmail(email)
    
    if (success) {
      return NextResponse.json({
        message: 'Test email sent successfully',
        recipient: email,
        timestamp: new Date().toISOString()
      })
    } else {
      return NextResponse.json({
        error: 'Failed to send test email',
        recipient: email,
        timestamp: new Date().toISOString()
      }, { status: 500 })
    }
    
  } catch (error) {
    console.error('❌ Error in test email endpoint:', error)
    
    return NextResponse.json({
      error: 'Failed to send test email',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}