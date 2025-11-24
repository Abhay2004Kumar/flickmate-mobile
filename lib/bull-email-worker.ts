import { Worker, Job } from 'bullmq'
import { getRedisClient, QUEUE_NAMES } from './queue'
import { sendDonationEmail, DonationEmailData } from './email-service'

/**
 * Email Worker for BullMQ
 * Processes email jobs from Redis queue
 */
export class BullMQEmailWorker {
  private isRunning = false
  private worker: Worker | null = null

  /**
   * Start processing email jobs
   */
  async start(): Promise<void> {
    try {
      console.log('🚀 Starting BullMQ Email Worker...')
      
      const connection = getRedisClient()
      
      // Create BullMQ worker
      this.worker = new Worker(
        QUEUE_NAMES.DONATION_EMAIL,
        async (job: Job) => {
          if (job.name === 'donation_thank_you') {
            return await this.processDonationEmail(job)
          }
          throw new Error(`Unknown job type: ${job.name}`)
        },
        {
          connection,
          concurrency: 5, // Process up to 5 jobs simultaneously
        }
      )
      
      this.isRunning = true
      
      console.log('✅ BullMQ Email Worker started successfully!')
      console.log('👂 Processing email jobs from Redis queue...')
      
      // Update service status
      const { setEmailWorkerStatus } = await import('./service-status')
      setEmailWorkerStatus(true)
      
    } catch (error) {
      console.error('❌ Failed to start Bull Email Worker:', error)
      // Update service status
      const { setEmailWorkerStatus } = await import('./service-status')
      setEmailWorkerStatus(false)
      throw error
    }
  }

  /**
   * Process donation thank you email job
   */
  private async processDonationEmail(job: Job): Promise<void> {
    const { donorEmail, donorName, amount, transactionId } = job.data as DonationEmailData
    
    try {
      console.log(`📨 Processing donation email job ${job.id}`)
      console.log(`   📧 Recipient: ${donorName} <${donorEmail}>`)
      console.log(`   💰 Amount: ₹${amount}`)
      console.log(`   🎫 Transaction: ${transactionId}`)
      
      // Update job progress
      await job.updateProgress(25)
      
      // Send the email
      const success = await sendDonationEmail(job.data as DonationEmailData)
      
      await job.updateProgress(75)
      
      if (success) {
        await job.updateProgress(100)
        console.log(`✅ Donation email sent successfully for job ${job.id}`)
      } else {
        throw new Error('Failed to send donation email')
      }
      
    } catch (error) {
      console.error(`❌ Error processing donation email job ${job.id}:`, error)
      throw error // This will mark the job as failed and trigger retry
    }
  }

  /**
   * Stop the email worker
   */
  async stop(): Promise<void> {
    try {
      console.log('🛑 Stopping Bull Email Worker...')
      
      this.isRunning = false
      
      // The queue will be closed by the queue manager
      // We just need to update the status
      
      console.log('✅ BullMQ Email Worker stopped')
      
      // Update service status
      const { setEmailWorkerStatus } = await import('./service-status')
      setEmailWorkerStatus(false)
      
    } catch (error) {
      console.error('❌ Error stopping BullMQ Email Worker:', error)
      // Update service status anyway
      const { setEmailWorkerStatus } = await import('./service-status')
      setEmailWorkerStatus(false)
    }
  }

  /**
   * Check if worker is running
   */
  isWorkerRunning(): boolean {
    return this.isRunning
  }

  /**
   * Get queue statistics
   */
  async getStats() {
    const { getQueueStats } = await import('./queue')
    return await getQueueStats()
  }
}

/**
 * Singleton instance of BullMQ Email Worker
 */
let bullMQEmailWorkerInstance: BullMQEmailWorker | null = null

/**
 * Get or create the BullMQ email worker instance
 */
export function getBullMQEmailWorker(): BullMQEmailWorker {
  if (!bullMQEmailWorkerInstance) {
    bullMQEmailWorkerInstance = new BullMQEmailWorker()
  }
  return bullMQEmailWorkerInstance
}

/**
 * Start the BullMQ email worker (convenience function)
 */
export async function startBullMQEmailWorker(): Promise<void> {
  const worker = getBullMQEmailWorker()
  await worker.start()
}

/**
 * Stop the BullMQ email worker (convenience function)
 */
export async function stopBullMQEmailWorker(): Promise<void> {
  if (bullMQEmailWorkerInstance) {
    await bullMQEmailWorkerInstance.stop()
    bullMQEmailWorkerInstance = null
  }
}

// Legacy exports for backward compatibility
export const getBullEmailWorker = getBullMQEmailWorker
export const startBullEmailWorker = startBullMQEmailWorker
export const stopBullEmailWorker = stopBullMQEmailWorker