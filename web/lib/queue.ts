import { Queue } from 'bullmq'
import Redis from 'ioredis'

// Redis connection configuration
const getRedisConfig = () => {
  // If Redis URL is provided (for cloud services), use it
  if (process.env.REDIS_URL) {
    console.log('🔗 Using Redis URL configuration for cloud service')
    return process.env.REDIS_URL
  }
  
  // Otherwise use individual parameters
  console.log('🔗 Using Redis individual parameters configuration')
  return {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0'),
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: null, // Required by BullMQ for blocking operations
    connectTimeout: 60000,
    lazyConnect: true,
  }
}

const redisConfig = getRedisConfig()

// Create Redis connection
let redisClient: Redis | null = null

/**
 * Get or create Redis connection
 */
export function getRedisClient(): Redis {
  if (!redisClient) {
    console.log('🔗 Creating Redis connection...')
    
    // Create Redis client based on config type
    if (typeof redisConfig === 'string') {
      // Redis URL - add BullMQ specific options
      redisClient = new Redis(redisConfig, {
        maxRetriesPerRequest: null, // Required by BullMQ
      })
    } else {
      // Redis options object - already has maxRetriesPerRequest: null
      redisClient = new Redis(redisConfig)
    }
    
    redisClient.on('connect', () => {
      console.log('✅ Redis connected successfully')
      // Update service status
      import('./service-status').then(({ setRedisStatus }) => {
        setRedisStatus(true)
      })
    })
    
    redisClient.on('error', (err) => {
      console.error('❌ Redis connection error:', err)
      // Update service status
      import('./service-status').then(({ setRedisStatus }) => {
        setRedisStatus(false)
      })
    })
    
    redisClient.on('close', () => {
      console.log('🔌 Redis connection closed')
      // Update service status
      import('./service-status').then(({ setRedisStatus }) => {
        setRedisStatus(false)
      })
    })
  }
  
  return redisClient
}

// Queue names
export const QUEUE_NAMES = {
  DONATION_EMAIL: 'donation_email',
  CONFIRMATION_EMAIL: 'confirmation_email',
}

// Email queue instance
let emailQueue: Queue | null = null

/**
 * Initialize Bull Queue with Redis
 */
export async function initQueue(): Promise<void> {
  try {
    console.log('🚀 Initializing Bull Queue with Redis...')
    
    // Get Redis connection
    const redis = getRedisClient()
    
    // Test Redis connection
    await redis.ping()
    console.log('🏓 Redis ping successful')
    
    // Create email queue with BullMQ configuration
    const connection = typeof redisConfig === 'string' 
      ? new Redis(redisConfig, { maxRetriesPerRequest: null })
      : new Redis(redisConfig)
    
    emailQueue = new Queue(QUEUE_NAMES.DONATION_EMAIL, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: 10, // Keep last 10 completed jobs
        removeOnFail: 5,      // Keep last 5 failed jobs
      },
    })
    
    console.log('✅ Email queue initialized successfully')
    
    // Queue initialized successfully
    console.log('📋 Queue event handlers will be set up by the worker')
    
    // Update service status
    const { setQueueStatus } = await import('./service-status')
    setQueueStatus(true)
    
  } catch (error) {
    console.error('❌ Failed to initialize queue:', error)
    // Update service status
    const { setQueueStatus } = await import('./service-status')
    setQueueStatus(false)
    throw error
  }
}

/**
 * Get the email queue instance
 */
export function getEmailQueue(): Queue | null {
  return emailQueue
}

/**
 * Add a job to the email queue
 */
export async function addEmailJob(jobName: string, data: Record<string, unknown>, options?: { priority?: number; delay?: number }): Promise<boolean> {
  try {
    if (!emailQueue) {
      console.error('❌ Email queue not initialized')
      return false
    }
    
    const job = await emailQueue.add(jobName, data, {
      priority: 1,
      delay: 0,
      ...options,
    })
    
    console.log(`📨 Email job ${job.id} added to queue: ${jobName}`)
    return true
    
  } catch (error) {
    console.error('❌ Error adding job to queue:', error)
    return false
  }
}

/**
 * Close Redis connection and queue
 */
export async function closeQueue(): Promise<void> {
  try {
    if (emailQueue) {
      await emailQueue.close()
      emailQueue = null
      console.log('📫 Email queue closed')
    }
    
    if (redisClient) {
      redisClient.disconnect()
      redisClient = null
      console.log('🔌 Redis connection closed')
    }
    
    // Update service status
    const { setQueueStatus, setRedisStatus } = await import('./service-status')
    setQueueStatus(false)
    setRedisStatus(false)
    
  } catch (error) {
    console.error('❌ Error closing queue:', error)
  }
}

/**
 * Get queue statistics
 */
export async function getQueueStats() {
  if (!emailQueue) {
    return null
  }
  
  try {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      emailQueue.getJobs(['waiting']),
      emailQueue.getJobs(['active']),
      emailQueue.getJobs(['completed']),
      emailQueue.getJobs(['failed']),
      emailQueue.getJobs(['delayed']),
    ])
    
    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    }
  } catch (error) {
    console.error('❌ Error getting queue stats:', error)
    return null
  }
}