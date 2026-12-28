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

// Bound bursts per server process, also for guests without account sessions.
const attempts = new Map<string, number[]>()
function limited(req: NextRequest) {
  const now = Date.now()
  const source = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'local'
  if (attempts.size >= 2048)
    for (const [key, values] of attempts) if ((values.at(-1) ?? 0) < now - 60000) attempts.delete(key)
  if (attempts.size >= 2048 && !attempts.has(source)) return true
  const list = (attempts.get(source) || []).filter((t) => t > now - 60000)
  if (list.length >= 10) return true
  attempts.set(source, [...list, now])
  return false
}
export async function POST(req: NextRequest) {
  if (
    !req.headers.get('content-type')?.includes('application/json') ||
    req.headers.get('sec-fetch-site') === 'cross-site'
  )
    return NextResponse.json({ error: 'Invalid checkout request' }, { status: 400 })
  const parsed = donationInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalidDonation()
  if (!donationsEnabled()) return unavailableDonation()
  if (limited(req))
    return NextResponse.json({ error: 'Too many checkout attempts. Try again in a minute.' }, { status: 429 })
  const input = parsed.data
  if (
    input.testMode !== undefined &&
    input.testMode !== process.env.STRIPE_SECRET_KEY?.trim().startsWith('sk_test_')
  )
    return NextResponse.json(
      { error: 'Stripe keys are not in the same mode. Contact FlickMate support.' },
      { status: 503 },
    )
  try {
    const base = new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000')
    if (!['localhost', '127.0.0.1'].includes(base.hostname) && base.protocol !== 'https:') throw Error()
    const session = await stripeServer().checkout.sessions.create({
      mode: 'payment',
      submit_type: 'donate',
      customer_email: input.donorEmail,
      metadata: { platform: 'FlickMate', type: 'donation' },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'inr',
            unit_amount: input.amount,
            product_data: { name: 'Support FlickMate' },
          },
        },
      ],
      payment_intent_data: { metadata: donationMetadata(input), receipt_email: input.donorEmail },
      success_url: base.origin + '/support?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: base.origin + '/support?cancelled=1',
    })
    if (!session.url) throw Error()
    return NextResponse.json({ url: session.url }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return paymentFailure(e)
  }
}
