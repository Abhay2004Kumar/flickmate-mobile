/**
 * Next.js Instrumentation File
 * This file runs when the Next.js server starts up
 * Perfect for initializing background services
 */

export async function register() {
  // Only run on server side
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.DISABLE_EMAIL_WORKER !== '1') {
    console.log('🎯 Instrumentation: Starting FlickMate background services...')
    
    try {
      // Import and initialize services
      const { initializeServices } = await import('./lib/startup')
      console.log('🎯 Instrumentation: Calling initializeServices...')
      await initializeServices()
      console.log('🎯 Instrumentation: Background services started successfully!')
    } catch (error) {
      console.error('❌ Instrumentation: Failed to start background services:', error)
      console.log('⚠️ Application will continue but email functionality may not work')
    }
  }
}