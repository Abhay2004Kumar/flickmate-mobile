import { NextRequest, NextResponse } from 'next/server'
import { stripeServer } from '@/lib/stripe'
import { headers } from 'next/headers'
import { addEmailJob } from '@/lib/queue'
import { addSimpleEmailJob } from '@/lib/simple-email-queue'
import { DonationEmailData, sendDonationEmail } from '@/lib/email-service'

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!

export async function POST(req: NextRequest) {
  const body = await req.text()
  const headersList = await headers()
  const sig = headersList.get('stripe-signature')!

  let event

  try {
    event = stripeServer().webhooks.constructEvent(body, sig, endpointSecret)
  } catch {
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 })
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        if (
          event.data.object.metadata.platform === 'FlickMate' &&
          event.data.object.metadata.type === 'donation' &&
          event.data.object.currency === 'inr' &&
          event.livemode
        )
          await handlePaymentSuccess(event.data.object)
        break
    }
  } catch {
    console.error('Error processing donation webhook')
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
  try {
    const donorEmail = paymentIntent.metadata?.donorEmail || paymentIntent.receipt_email
    const donorName = paymentIntent.metadata?.donorName || 'Anonymous'
    const donationAmount = paymentIntent.amount / 100
    const timestamp = new Date().toISOString()

    // Queue email task for background processing
    if (donorEmail) {
      const emailData: DonationEmailData = {
        donorName: donorName,
        donorEmail: donorEmail,
        amount: donationAmount,
        transactionId: paymentIntent.id,
        timestamp: timestamp,
      }

      // Try multiple email delivery methods
      let emailSent = false

      try {
        // Method 1: Try BullMQ (Redis queue)
        const emailQueued = await addEmailJob(
          'donation_thank_you',
          emailData as unknown as Record<string, unknown>,
        )
        if (emailQueued) {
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
          const directSent = await sendDonationEmail(emailData)
          if (directSent) {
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
  } catch (error) {
    console.error('❌ Error handling payment success:', error)
    // Even if email queueing fails, we don't want to fail the webhook
    // The payment was successful, so we should return success
  }
}
