import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { headers } from 'next/headers'

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!

export async function POST(req: NextRequest) {
  const body = await req.text()
  const headersList = await headers()
  const sig = headersList.get('stripe-signature')!

  let event

  try {
    event = stripe.webhooks.constructEvent(body, sig, endpointSecret)
  } catch (err) {
    const error = err as Error
    console.error(`Webhook signature verification failed: ${error.message}`)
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
  console.log(`Payment succeeded: ${paymentIntent.id}`)
  
  try {
    const donorEmail = paymentIntent.metadata?.donorEmail || paymentIntent.receipt_email
    const donorName = paymentIntent.metadata?.donorName || 'Anonymous'
    const donationAmount = paymentIntent.amount / 100
    
    // Log the successful donation with donor details
    console.log('🎉 New Donation Received!')
    console.log(`Amount: ₹${donationAmount}`)
    console.log(`Donor: ${donorName} (${donorEmail})`)
    console.log(`Payment Intent ID: ${paymentIntent.id}`)
    console.log(`Timestamp: ${new Date().toISOString()}`)
    
    // You can add additional functionality here:
    // - Send thank you email to donor
    // - Log to analytics service
    // - Update donation counter
    // - Send notification to team
    
    console.log('✅ Donation processed successfully')
    
  } catch (error) {
    console.error('Error handling payment success:', error)
  }
}

// Subscription functions removed - keeping only donation functionality