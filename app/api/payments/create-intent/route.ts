import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'

export async function POST(req: NextRequest) {
  try {
    const { amount, currency = 'inr', type } = await req.json()

    // Validate amount (amount is in paisa, so 5000 paisa = ₹50)
    if (!amount || amount < 5000) { // Minimum ₹50 (5000 paisa)
      return NextResponse.json(
        { error: 'Invalid amount. Minimum amount is ₹50' },
        { status: 400 }
      )
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        type,
        platform: 'FlickMate',
      },
    })

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
    })
  } catch (error) {
    console.error('Error creating payment intent:', error)
    return NextResponse.json(
      { error: 'Failed to create payment intent' },
      { status: 500 }
    )
  }
}