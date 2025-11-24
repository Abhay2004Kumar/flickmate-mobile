/**
 * Simple in-memory email queue as a fallback
 * This works without external dependencies like Redis
 */

import { sendDonationEmail, DonationEmailData } from './email-service'
import { setSimpleEmailQueueStatus } from './service-status'

interface EmailJob {
  id: string
  data: DonationEmailData
  attempts: number
  maxAttempts: number
  createdAt: Date
  status: 'pending' | 'processing' | 'completed' | 'failed'
}

class SimpleEmailQueue {
  private jobs: EmailJob[] = []
  private isProcessing = false
  private intervalId: NodeJS.Timeout | null = null

  /**
   * Add email job to queue
   */
  async addJob(data: DonationEmailData): Promise<boolean> {
    try {
      const job: EmailJob = {
        id: `job_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        data,
        attempts: 0,
        maxAttempts: 3,
        createdAt: new Date(),
        status: 'pending'
      }

      this.jobs.push(job)
      console.log(`📨 Email job ${job.id} added to simple queue`)
      
      // Start processing if not already running
      if (!this.isProcessing) {
        this.startProcessing()
      }

      return true
    } catch (error) {
      console.error('❌ Error adding job to simple queue:', error)
      return false
    }
  }

  /**
   * Start processing jobs
   */
  startProcessing(): void {
    if (this.isProcessing) return

    this.isProcessing = true
    console.log('🚀 Starting simple email queue processing...')

    // Process jobs every 2 seconds
    this.intervalId = setInterval(() => {
      this.processJobs()
    }, 2000)

    // Update service status
    setSimpleEmailQueueStatus(true)
  }

  /**
   * Stop processing jobs
   */
  stopProcessing(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    this.isProcessing = false
    console.log('🛑 Simple email queue processing stopped')

    // Update service status
    setSimpleEmailQueueStatus(false)
  }

  /**
   * Process pending jobs
   */
  private async processJobs(): Promise<void> {
    const pendingJobs = this.jobs.filter(job => job.status === 'pending')
    
    if (pendingJobs.length === 0) return

    for (const job of pendingJobs.slice(0, 2)) { // Process 2 jobs at a time
      await this.processJob(job)
    }

    // Clean up old completed/failed jobs (keep last 10)
    this.jobs = this.jobs
      .filter(job => job.status === 'pending' || job.status === 'processing')
      .concat(
        this.jobs
          .filter(job => job.status === 'completed' || job.status === 'failed')
          .slice(-10)
      )
  }

  /**
   * Process a single job
   */
  private async processJob(job: EmailJob): Promise<void> {
    try {
      job.status = 'processing'
      job.attempts++

      console.log(`📧 Processing email job ${job.id} (attempt ${job.attempts}/${job.maxAttempts})`)
      console.log(`   📧 Recipient: ${job.data.donorEmail}`)
      console.log(`   💰 Amount: ₹${job.data.amount}`)

      const success = await sendDonationEmail(job.data)

      if (success) {
        job.status = 'completed'
        console.log(`✅ Email job ${job.id} completed successfully`)
      } else {
        throw new Error('Email sending failed')
      }

    } catch (error) {
      console.error(`❌ Email job ${job.id} failed:`, error)

      if (job.attempts >= job.maxAttempts) {
        job.status = 'failed'
        console.error(`💀 Email job ${job.id} permanently failed after ${job.attempts} attempts`)
      } else {
        job.status = 'pending' // Will retry
        console.log(`🔄 Email job ${job.id} will retry (attempt ${job.attempts + 1}/${job.maxAttempts})`)
      }
    }
  }

  /**
   * Get queue statistics
   */
  getStats() {
    const stats = {
      pending: this.jobs.filter(job => job.status === 'pending').length,
      processing: this.jobs.filter(job => job.status === 'processing').length,
      completed: this.jobs.filter(job => job.status === 'completed').length,
      failed: this.jobs.filter(job => job.status === 'failed').length,
      total: this.jobs.length,
      isProcessing: this.isProcessing
    }
    return stats
  }

  /**
   * Check if worker is running
   */
  isRunning(): boolean {
    return this.isProcessing
  }
}

// Singleton instance
let simpleEmailQueue: SimpleEmailQueue | null = null

/**
 * Get or create simple email queue instance
 * Auto-starts processing if not already running
 */
export function getSimpleEmailQueue(): SimpleEmailQueue {
  if (!simpleEmailQueue) {
    simpleEmailQueue = new SimpleEmailQueue()
  }
  
  // Auto-start processing if not running (handles module reloads)
  if (!simpleEmailQueue.isRunning()) {
    console.log('📧 Auto-starting simple queue processing')
    simpleEmailQueue.startProcessing()
  }
  
  return simpleEmailQueue
}

/**
 * Add email job to simple queue
 */
export async function addSimpleEmailJob(data: DonationEmailData): Promise<boolean> {
  const queue = getSimpleEmailQueue()
  return await queue.addJob(data)
}

/**
 * Start simple email processing
 */
export function startSimpleEmailQueue(): void {
  console.log('📧 Starting simple email queue...')
  const queue = getSimpleEmailQueue()
  queue.startProcessing()
}

/**
 * Stop simple email processing
 */
export function stopSimpleEmailQueue(): void {
  if (simpleEmailQueue) {
    simpleEmailQueue.stopProcessing()
  }
}