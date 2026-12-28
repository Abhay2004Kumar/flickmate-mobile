import { startEmailWorker } from '@/lib/email-worker'
import { initQueue } from '@/lib/queue'
import { startSimpleEmailQueue, stopSimpleEmailQueue} from '@/lib/simple-email-queue'

// Track initialization status to prevent multiple initializations
let isInitialized = false
let isInitializing = false

// Store service references for health checks
// emailWorkerInstance removed as it was unused

// Export for debugging
export function getInitializationStatus() {
  return { isInitialized, isInitializing }
}

/**
 * Initialize background services
 * This function sets up RabbitMQ and starts the email worker
 * 
 * Why we need this:
 * - Ensures RabbitMQ connection is established when app starts
 * - Starts email worker to process background tasks
 * - Provides graceful error handling for service initialization
 */
export async function initializeServices() {
  // Prevent multiple initializations
  if (isInitialized || isInitializing) {
    console.log('⚠️ Services already initialized or initializing, skipping...')
    return
  }
  
  isInitializing = true
  try {
    console.log('🚀 Initializing FlickMate background services...')
    
    // Start simple email queue first (reliable fallback)
    console.log('📧 Starting simple email queue...')
    startSimpleEmailQueue()
    // Simple email queue started and auto-manages its instance
    
    try {
      // Try to initialize Redis Queue as additional option
      console.log('🔗 Setting up Redis Queue (optional)...')
      await initQueue()
      
      // Try to start Bull email worker
      console.log('📧 Starting Bull email worker (optional)...')
      await startEmailWorker()
      console.log('✅ BullMQ email worker started as additional processor')
    } catch (redisError) {
      console.warn('⚠️ Redis/BullMQ setup failed, using simple queue only:', redisError instanceof Error ? redisError.message : 'Unknown error')
      // Continue with simple queue - don't fail initialization
    }
    
    console.log('✅ All background services initialized successfully!')
    
    // Mark as initialized AFTER all services are set up
    isInitialized = true
    isInitializing = false
    
    // Log final status for debugging
    console.log(`🎯 Initialization complete - isInitialized: ${isInitialized}, isInitializing: ${isInitializing}`)
    
    // Set up graceful shutdown
    setupGracefulShutdown()
    
  } catch (error) {
    console.error('❌ Failed to initialize background services:', error)
    console.error('⚠️ Application will continue but email functionality may not work')
    
    // Reset initialization flags and references on error
    isInitializing = false
    // Don't reset service status as simple queue might still be working
    // Don't set isInitialized to true on error
    
    // Don't throw error - let the app start even if background services fail
    // This ensures the main application remains functional
  }
}

/**
 * Set up graceful shutdown handlers
 * This ensures RabbitMQ connections are closed properly when app shuts down
 */
function setupGracefulShutdown() {
  const shutdown = async (signal: string) => {
    console.log(`\n🛑 Received ${signal}, shutting down gracefully...`)
    
    try {
      // Import here to avoid circular dependencies
      const { stopEmailWorker } = await import('@/lib/email-worker')
      const { closeQueue } = await import('@/lib/queue')
      
      // Stop simple email queue
      stopSimpleEmailQueue()
      
      try {
        // Stop Bull email worker if it was started
        await stopEmailWorker()
        
        // Close Redis Queue if it was initialized
        await closeQueue()
      } catch (error) {
        console.warn('⚠️ Error stopping Redis services (non-critical):', error instanceof Error ? error.message : 'Unknown error')
      }
      
      console.log('✅ Background services shut down gracefully')
      
    } catch (error) {
      console.error('❌ Error during graceful shutdown:', error)
    }
    
    // Exit the process
    process.exit(0)
  }
  
  // Handle different shutdown signals
  process.on('SIGTERM', () => shutdown('SIGTERM'))  // Docker/Kubernetes
  process.on('SIGINT', () => shutdown('SIGINT'))    // Ctrl+C
  process.on('SIGUSR1', () => shutdown('SIGUSR1'))  // Nodemon restart
  process.on('SIGUSR2', () => shutdown('SIGUSR2'))  // Nodemon restart
}

/**
 * Health check for background services
 * This can be used by monitoring systems or API endpoints
 */
export async function checkServicesHealth(): Promise<{
  redis: boolean
  queue: boolean
  emailWorker: boolean
  simpleEmailQueue: boolean
  overall: boolean
}> {
  try {
    console.log('🔍 Checking services health...')
    console.log('🔍 Debug - Initialized:', isInitialized, 'Initializing:', isInitializing)
    
    // Small delay to ensure services have time to initialize
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Use centralized service status
    const { getServiceStatus } = await import('@/lib/service-status')
    const status = getServiceStatus()
    
    return {
      redis: status.redis,
      queue: status.queue,
      emailWorker: status.emailWorker,
      simpleEmailQueue: status.simpleEmailQueue,
      overall: status.overall
    }
    
  } catch (error) {
    console.error('❌ Error checking services health:', error)
    return {
      redis: false,
      queue: false,
      emailWorker: false,
      simpleEmailQueue: false,
      overall: false
    }
  }
}