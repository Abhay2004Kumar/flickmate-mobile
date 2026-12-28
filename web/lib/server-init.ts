/**
 * Server initialization for FlickMate
 * This file runs when the Next.js server starts
 * 
 * It initializes:
 * - RabbitMQ connection
 * - Email worker for background email processing
 * - Graceful shutdown handlers
 */

// Only run initialization in server environment
if (typeof window === 'undefined') {
  console.log('🔄 Server-init: Starting service initialization...')
  
  // Use async function for initialization
  async function initServices() {
    try {
      console.log('🔄 Server-init: Importing startup module...')
      const { initializeServices } = await import('@/lib/startup')
      console.log('🔄 Server-init: Calling initializeServices...')
      await initializeServices()
      console.log('🔄 Server-init: Services initialization completed successfully')
    } catch (error) {
      console.error('❌ Failed to initialize server services:', error)
      console.log('⚠️ Server will continue but background services may not work')
    }
  }
  
  // Call initialization
  initServices()
}

// Export empty object to satisfy ES module requirements
export {}