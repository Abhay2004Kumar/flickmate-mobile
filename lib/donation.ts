import { z } from 'zod'
import { NextResponse } from 'next/server'
export function donationsEnabled() {
  const secret = process.env.STRIPE_SECRET_KEY?.trim()
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  if (process.env.NODE_ENV !== 'production' && secret?.startsWith('sk_test_'))
    return !!publishable?.startsWith('pk_test_')
  const origin = process.env.NEXTAUTH_URL
  return !!(
    secret?.startsWith('sk_live_') &&
    publishable?.startsWith('pk_live_') &&
    origin &&
    URL.canParse(origin) &&
    new URL(origin).protocol === 'https:'
  )
}
export const unavailableDonation = () =>
  NextResponse.json({ error: 'Donations are currently unavailable.' }, { status: 503 })

export const donationInput = z.object({
  amount: z.number().int().min(5000).max(99999900).multipleOf(100),
  donorEmail: z.string().trim().email().max(254),
  donorName: z
    .string()
    .trim()
    .max(80)
    .regex(/^[^<>\r\n]*$/)
    .optional(),
  testMode: z.boolean().optional(),
  type: z.literal('donation').optional(),
  currency: z.literal('inr').optional(),
})

export function donationMetadata(input: z.infer<typeof donationInput>) {
  return {
    type: 'donation',
    platform: 'FlickMate',
    donorName: input.donorName || 'Anonymous',
    donorEmail: input.donorEmail,
    donationAmount: '₹' + input.amount / 100,
  }
}
export const invalidDonation = () =>
  NextResponse.json(
    { error: 'Enter a valid email and a whole amount between ₹50 and ₹999,999.' },
    { status: 400 },
  )
export function paymentFailure(e: unknown) {
  const issue = e as { type?: string; code?: string }
  console.error('Donation checkout unavailable', issue?.type, issue?.code)
  const error =
    issue?.type === 'StripeAuthenticationError'
      ? 'Stripe is not configured correctly. Please contact FlickMate support.'
      : 'Stripe checkout is unavailable right now. Please try again later.'
  return NextResponse.json({ error }, { status: 503 })
}
