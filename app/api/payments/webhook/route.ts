import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { headers } from 'next/headers'
import { addEmailJob } from '@/lib/queue'
import { addSimpleEmailJob } from '@/lib/simple-email-queue'
import { DonationEmailData, sendDonationEmail } from '@/lib/email-service'

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!

// Simple counter for debugging
let webhookCallCount = 0

export async function POST(req: NextRequest) {
  webhookCallCount++
  console.log(`🕸️ Webhook received! (Call #${webhookCallCount})`)
  
  const body = await req.text()
  const headersList = await headers()
  const sig = headersList.get('stripe-signature')!

  console.log('🔍 Webhook Debug:')
  console.log('   - Body length:', body.length)
  console.log('   - Has signature:', !!sig)
  console.log('   - Endpoint secret configured:', !!endpointSecret)

  let event

  try {
    event = stripe.webhooks.constructEvent(body, sig, endpointSecret)
    console.log('✅ Webhook signature verified')
    console.log('🎯 Event type:', event.type)
    console.log('🆔 Event ID:', event.id)
  } catch (err) {
    const error = err as Error
    console.error(`❌ Webhook signature verification failed: ${error.message}`)
    return NextResponse.json(
      { error: 'Webhook signature verification failed' },
      { status: 400 }
    )
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSuccess(event.data.object)
        break
        
      default:
        console.log(`Unhandled event type ${event.type}`)
    }
  } catch (error) {
    console.error('Error processing webhook:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}

interface PaymentIntent {
  id: string
  amount: number
  receipt_email?: string | null
  metadata?: Record<string, string>
}

async function handlePaymentSuccess(paymentIntent: PaymentIntent) {
  console.log(`💳 Payment succeeded: ${paymentIntent.id}`)
  
  try {
    // Debug: Log all available data
    console.log('🔍 PaymentIntent Debug Data:')
    console.log('   - ID:', paymentIntent.id)
    console.log('   - Amount (paisa):', paymentIntent.amount)
    console.log('   - Receipt Email:', paymentIntent.receipt_email)
    console.log('   - Metadata:', JSON.stringify(paymentIntent.metadata, null, 2))
    
    const donorEmail = paymentIntent.metadata?.donorEmail || paymentIntent.receipt_email
    const donorName = paymentIntent.metadata?.donorName || 'Anonymous'
    const donationAmount = paymentIntent.amount / 100
    const timestamp = new Date().toISOString()
    
    // Log the successful donation with donor details
    console.log('🎉 New Donation Received!')
    console.log(`💰 Amount: ₹${donationAmount}`)
    console.log(`👤 Donor: ${donorName} (${donorEmail})`)
    console.log(`🆔 Payment Intent ID: ${paymentIntent.id}`)
    console.log(`⏰ Timestamp: ${timestamp}`)
    
    // Validation check
    if (!donorEmail) {
      console.error('❌ No donor email found in payment intent!')
      console.error('   - receipt_email:', paymentIntent.receipt_email)
      console.error('   - metadata.donorEmail:', paymentIntent.metadata?.donorEmail)
      return // Exit early if no email
    }
    
    // Queue email task for background processing
    if (donorEmail) {
      const emailData: DonationEmailData = {
        donorName: donorName,
        donorEmail: donorEmail,
        amount: donationAmount,
        transactionId: paymentIntent.id,
        timestamp: timestamp
      }
      
      // Try multiple email delivery methods
      let emailSent = false
      
      try {
        // Method 1: Try BullMQ (Redis queue)
        const emailQueued = await addEmailJob('donation_thank_you', emailData as unknown as Record<string, unknown>)
        if (emailQueued) {
          console.log('📨 Thank you email job added to BullMQ for background processing')
          emailSent = true
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.warn('⚠️ BullMQ failed, trying fallback method:', errorMessage)
      }
      
      if (!emailSent) {
        try {
          // Method 2: Try simple in-memory queue
          const simpleQueued = await addSimpleEmailJob(emailData)
          if (simpleQueued) {
            console.log('📨 Thank you email job added to simple queue for processing')
            emailSent = true
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          console.warn('⚠️ Simple queue failed, trying direct email:', errorMessage)
        }
      }
      
      if (!emailSent) {
        try {
          // Method 3: Send email immediately (synchronous fallback)
          console.log('📨 Sending thank you email immediately (synchronous fallback)')
          const directSent = await sendDonationEmail(emailData)
          if (directSent) {
            console.log('✅ Thank you email sent directly')
            emailSent = true
          }
        } catch (error) {
          console.error('❌ All email methods failed:', error)
        }
      }
      
      if (!emailSent) {
        console.error('💀 Failed to send thank you email via all methods')
        // Could store in database for manual retry later
      }
    } else {
      console.warn('⚠️ No donor email available, skipping thank you email')
    }
    
    // Additional functionality can be added here:
    // - Log to analytics service
    // - Update donation counter in database
    // - Send Slack/Discord notification to team
    // - Update donation statistics
    
    console.log('✅ Donation processed successfully')
    
  } catch (error) {
    console.error('❌ Error handling payment success:', error)
    // Even if email queueing fails, we don't want to fail the webhook
    // The payment was successful, so we should return success
  }
}

// Subscription functions removed - keeping only donation functionality