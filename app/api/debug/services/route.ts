import { NextResponse } from 'next/server'

/**
 * Debug endpoint to check service status directly
 * GET /api/debug/services
 */
export async function GET() {
  try {
    console.log('🔍 Debug endpoint called')
    
    // Check centralized status
    const { getServiceStatus } = await import('@/lib/service-status')
    const centralizedStatus = getServiceStatus()
    
    // Check direct imports
    const { getEmailQueue } = await import('@/lib/queue')
    const { getBullEmailWorker } = await import('@/lib/bull-email-worker')
    const { getSimpleEmailQueue } = await import('@/lib/simple-email-queue')
    
    const queue = getEmailQueue()
    const worker = getBullEmailWorker()
    const simpleQueue = getSimpleEmailQueue() // This will auto-start if needed
    
    console.log('🔍 Direct check - Queue:', queue ? 'exists' : 'null')
    console.log('🔍 Direct check - Worker:', worker ? 'exists' : 'null')
    console.log('🔍 Direct check - Worker running:', worker ? worker.isWorkerRunning() : 'n/a')
    console.log('🔍 Direct check - Simple Queue:', simpleQueue ? 'exists' : 'null')
    console.log('🔍 Direct check - Simple Queue stats:', simpleQueue ? simpleQueue.getStats() : 'n/a')
    
    // Check initialization status
    const { getInitializationStatus } = await import('@/lib/startup')
    const initStatus = getInitializationStatus()
    
    const response = {
      timestamp: new Date().toISOString(),
      centralizedStatus,
      directChecks: {
        queue: {
          queueExists: queue !== null,
          queueType: typeof queue
        },
        emailWorker: {
          workerExists: worker !== null,
          workerType: typeof worker,
          isRunning: worker ? worker.isWorkerRunning() : null
        },
        simpleEmailQueue: {
          queueExists: simpleQueue !== null,
          queueType: typeof simpleQueue,
          stats: simpleQueue ? simpleQueue.getStats() : null
        }
      },
      initialization: initStatus
    }
    
    console.log('🔍 Debug response:', JSON.stringify(response, null, 2))
    
    return NextResponse.json(response)
    
  } catch (error) {
    console.error('❌ Error in debug endpoint:', error)
    return NextResponse.json({
      error: 'Debug check failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}