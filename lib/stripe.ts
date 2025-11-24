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
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-11-17.clover',
})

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