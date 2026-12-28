import { loadStripe } from '@stripe/stripe-js'
import Stripe from 'stripe'

// Client-side Stripe
export const getStripe = () => {
  if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
    throw new Error('Missing Stripe publishable key')
  }

  return loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
}

// Server-side Stripe
let client: Stripe | undefined
export function stripeServer() {
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  if (!key) throw new Error('Missing Stripe configuration')
  return (client ??= new Stripe(key, {
    apiVersion: '2025-11-17.clover',
    timeout: 12000,
    maxNetworkRetries: 0,
  }))
}

// Pricing configuration
export const STRIPE_CONFIG = {
  donation: {
    amounts: [50, 100, 250, 500, 1000], // Default donation amounts in INR
    currency: 'inr',
  },
  premium: {
    monthly: {
      priceId: process.env.STRIPE_MONTHLY_PRICE_ID || '',
      amount: 100,
    },
    yearly: {
      priceId: process.env.STRIPE_YEARLY_PRICE_ID || '',
      amount: 1000,
    },
    currency: 'inr',
  },
}
