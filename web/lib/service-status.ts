/**
 * Centralized service status tracking
 * This module provides a simple way to track service health across different modules
 * Uses global process state to persist across module reloads in dev mode
 */

interface ServiceStatus {
  redis: boolean
  queue: boolean
  emailWorker: boolean
  simpleEmailQueue: boolean
  lastUpdated: Date
}

// Use global process to persist across module reloads in development
declare global {
  var __flickmate_service_status: ServiceStatus | undefined
}

// Initialize or get existing status from global
if (!global.__flickmate_service_status) {
  console.log('🔄 Initializing new service status in global state')
  global.__flickmate_service_status = {
    redis: false,
    queue: false,
    emailWorker: false,
    simpleEmailQueue: false,
    lastUpdated: new Date()
  }
} else {
  console.log('🔄 Using existing service status from global state:', global.__flickmate_service_status)
}

const serviceStatus = global.__flickmate_service_status

/**
 * Update Redis status
 */
export function setRedisStatus(status: boolean) {
  serviceStatus.redis = status
  serviceStatus.lastUpdated = new Date()
  global.__flickmate_service_status = serviceStatus
  console.log(`🔄 Service Status - Redis: ${status ? '✅ Connected' : '❌ Disconnected'}`)
}

/**
 * Update Queue status
 */
export function setQueueStatus(status: boolean) {
  serviceStatus.queue = status
  serviceStatus.lastUpdated = new Date()
  global.__flickmate_service_status = serviceStatus
  console.log(`🔄 Service Status - Queue: ${status ? '✅ Ready' : '❌ Not Ready'}`)
}

/**
 * Update Email Worker status
 */
export function setEmailWorkerStatus(status: boolean) {
  serviceStatus.emailWorker = status
  serviceStatus.lastUpdated = new Date()
  global.__flickmate_service_status = serviceStatus
  console.log(`🔄 Service Status - Email Worker: ${status ? '✅ Running' : '❌ Stopped'}`)
}

/**
 * Update Simple Email Queue status
 */
export function setSimpleEmailQueueStatus(status: boolean) {
  serviceStatus.simpleEmailQueue = status
  serviceStatus.lastUpdated = new Date()
  global.__flickmate_service_status = serviceStatus
  console.log(`🔄 Service Status - Simple Email Queue: ${status ? '✅ Running' : '❌ Stopped'}`)
}

/**
 * Get current service status
 */
export function getServiceStatus(): ServiceStatus & { overall: boolean } {
  // Overall health considers either BullMQ system OR simple queue working
  const bullMQWorking = serviceStatus.redis && serviceStatus.queue && serviceStatus.emailWorker
  const simpleQueueWorking = serviceStatus.simpleEmailQueue
  const overall = bullMQWorking || simpleQueueWorking
  
  console.log('📊 Current Service Status:')
  console.log(`   🔗 Redis: ${serviceStatus.redis ? '✅' : '❌'}`)
  console.log(`   📨 Queue: ${serviceStatus.queue ? '✅' : '❌'}`)
  console.log(`   📧 Email Worker: ${serviceStatus.emailWorker ? '✅' : '❌'}`)
  console.log(`   📧 Simple Email Queue: ${serviceStatus.simpleEmailQueue ? '✅' : '❌'}`)
  console.log(`   🎯 Overall: ${overall ? '✅' : '❌'} (BullMQ: ${bullMQWorking ? '✅' : '❌'}, Simple: ${simpleQueueWorking ? '✅' : '❌'})`)
  console.log(`   🕒 Last Updated: ${serviceStatus.lastUpdated.toISOString()}`)
  
  return {
    ...serviceStatus,
    overall
  }
}

/**
 * Reset all service statuses (for shutdown/restart)
 */
export function resetServiceStatus() {
  serviceStatus.redis = false
  serviceStatus.queue = false
  serviceStatus.emailWorker = false
  serviceStatus.simpleEmailQueue = false
  serviceStatus.lastUpdated = new Date()
  global.__flickmate_service_status = serviceStatus
  console.log('🔄 Service Status - All services reset to disconnected')
}