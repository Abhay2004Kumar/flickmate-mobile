import { NextRequest, NextResponse } from 'next/server'
import { stripeServer } from '@/lib/stripe'
import {
  donationsEnabled,
  unavailableDonation,
  donationInput,
  donationMetadata,
  invalidDonation,
  paymentFailure,
} from '@/lib/donation'

// Retained for clients using the original card form.
export async function POST(req: NextRequest) {
  const parsed = donationInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalidDonation()
  if (!donationsEnabled()) return unavailableDonation()
  const data = parsed.data
  try {
    const intent = await stripeServer().paymentIntents.create({
      amount: data.amount,
      currency: 'inr',
      payment_method_types: ['card'],
      metadata: donationMetadata(data),
      receipt_email: data.donorEmail,
    })
    return NextResponse.json(
      { clientSecret: intent.client_secret },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    return paymentFailure(error)
  }
}
