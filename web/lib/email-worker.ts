import { Worker, Job } from 'bullmq'
import { getRedisClient, QUEUE_NAMES } from './queue'
import { sendDonationEmail, DonationEmailData } from './email-service'
import { setEmailWorkerStatus } from './service-status'

/**
 * Email Worker Class using BullMQ and Redis
 * This worker runs in the background and processes email tasks from Redis queues
 * 
 * Why we need this:
 * - Handles emails asynchronously so payments aren't delayed
 * - Provides retry logic for failed emails
 * - Scales independently from the main application
 * - Uses Redis for reliable job persistence
 */
export class EmailWorker {
  private worker: Worker | null = null
  private isRunning = false

  /**
   * Start the email worker
   * This initializes BullMQ worker and begins processing messages from Redis
   */
  async start(): Promise<void> {
    try {
      console.log('🚀 Starting BullMQ Email Worker...')
      
      const connection = getRedisClient()
      
      // Create BullMQ worker
      this.worker = new Worker(
        QUEUE_NAMES.DONATION_EMAIL,
        async (job: Job) => {
          return await this.processDonationEmail(job)
        },
        {
          connection,
          concurrency: 5, // Process up to 5 jobs simultaneously
          removeOnComplete: { count: 10 }, // Keep last 10 completed jobs
          removeOnFail: { count: 50 }, // Keep last 50 failed jobs for debugging
        }
      )
      
      // Set up event handlers
      this.worker.on('completed', (job) => {
        console.log(`✅ Job ${job.id} completed successfully`)
      })
      
      this.worker.on('failed', (job, err) => {
        console.error(`❌ Job ${job?.id} failed:`, err.message)
      })
      
      this.worker.on('error', (err) => {
        console.error('❌ Worker error:', err)
      })
      
      this.isRunning = true
      
      console.log('✅ BullMQ Email Worker started successfully!')
      console.log('👂 Processing email jobs from Redis queue...')
      
      // Update service status
      setEmailWorkerStatus(true)
      
    } catch (error) {
      console.error('❌ Failed to start BullMQ Email Worker:', error)
      setEmailWorkerStatus(false)
      throw error
    }
  }

  /**
   * Process donation thank you email job
   * This is called by BullMQ worker for each job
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
      
      if (success) {
        await job.updateProgress(100)
        console.log(`✅ Donation email sent successfully for job ${job.id}`)
      } else {
        throw new Error('Failed to send donation email')
      }
      
    } catch (error) {
      console.error(`❌ Error processing donation email job ${job.id}:`, error)
      throw error // This will mark the job as failed and trigger retry if configured
    }
  }

  /**
   * Stop the email worker gracefully
   * This closes BullMQ worker and stops processing
   */
  async stop(): Promise<void> {
    try {
      console.log('🛑 Stopping BullMQ Email Worker...')
      
      this.isRunning = false
      
      if (this.worker) {
        await this.worker.close()
        this.worker = null
      }
      
      console.log('✅ BullMQ Email Worker stopped gracefully')
      
      // Update service status
      setEmailWorkerStatus(false)
      
    } catch (error) {
      console.error('❌ Error stopping BullMQ Email Worker:', error)
      setEmailWorkerStatus(false)
    }
  }

  /**
   * Check if worker is running
   */
  isWorkerRunning(): boolean {
    return this.isRunning
  }
}

/**
 * Singleton instance of EmailWorker
 * This ensures we only have one worker instance running
 */
let emailWorkerInstance: EmailWorker | null = null

/**
 * Get or create the email worker instance
 */
export function getEmailWorker(): EmailWorker {
  if (!emailWorkerInstance) {
    emailWorkerInstance = new EmailWorker()
  }
  return emailWorkerInstance
}

/**
 * Start the email worker (convenience function)
 */
export async function startEmailWorker(): Promise<void> {
  const worker = getEmailWorker()
  await worker.start()
}

/**
 * Stop the email worker (convenience function)
 */
export async function stopEmailWorker(): Promise<void> {
  if (emailWorkerInstance) {
    await emailWorkerInstance.stop()
    emailWorkerInstance = null
  }
}