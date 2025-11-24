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
  metadata?: Record<string, string>
}

async function handlePaymentSuccess(paymentIntent: PaymentIntent) {
  console.log(`Payment succeeded: ${paymentIntent.id}`)
  
  try {
    // For now, just log the successful donation
    console.log(`Donation received: ₹${paymentIntent.amount / 100}`)
    console.log(`Payment Intent ID: ${paymentIntent.id}`)
    console.log(`Metadata:`, paymentIntent.metadata)
    
    // TODO: Add transaction logging when database schema is updated
    // You can add email notifications, analytics, etc. here
    
  } catch (error) {
    console.error('Error handling payment success:', error)
  }
}

// Subscription functions removed - keeping only donation functionality