import { donationsEnabled } from '@/lib/donation'
import Link from 'next/link'
import { stripeServer } from '@/lib/stripe'
import { DonationButton } from '@/components/payment'

export const dynamic = 'force-dynamic'
export default async function Support({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; cancelled?: string }>
}) {
  if (!donationsEnabled()) {
    return (
      <section className="frame stacks">
        <p className="kicker">FlickMate</p>
        <h1>Support FlickMate</h1>
        <p className="subtitle">
          Donations are currently unavailable. You can still help other viewers by sharing a review or joining
          a discussion.
        </p>
        <div className="actions">
          <Link className="act hot" href="/community">
            Join the community
          </Link>
          <Link className="act" href="/contact">
            Contact support
          </Link>
        </div>
      </section>
    )
  }
  const { session_id: id, cancelled } = await searchParams
  let heading = cancelled ? 'Checkout cancelled' : 'Support FlickMate'
  let description = cancelled
    ? 'You left checkout before completing the donation.'
    : 'Choose an amount to continue to Stripe.'
  if (id) {
    heading = 'Payment unconfirmed'
    description = 'Check your payment status with Stripe before trying again.'
    if (/^cs_(test|live)_[a-zA-Z0-9]{10,200}$/.test(id)) {
      try {
        const s = await stripeServer().checkout.sessions.retrieve(id)
        if (
          s.metadata?.platform === 'FlickMate' &&
          s.metadata?.type === 'donation' &&
          s.payment_status === 'paid' &&
          s.currency === 'inr' &&
          s.amount_total
        ) {
          heading = s.livemode ? 'Thank you for supporting FlickMate' : 'Test checkout completed'
          description = s.livemode
            ? 'Your donation of ₹' + (s.amount_total / 100).toLocaleString('en-IN') + ' was successful.'
            : 'Stripe confirmed a test payment. No money was transferred.'
        }
      } catch {
        /* Never infer a successful payment from the URL. */
      }
    }
  }
  return (
    <section className="frame stacks">
      <p className="kicker">FlickMate</p>
      <h1>{heading}</h1>
      <p className="subtitle">{description}</p>
      <div className="actions">
        {!id && <DonationButton />}
        <Link className="act" href="/">
          Back to home
        </Link>
        {id && (
          <Link className="act" href="/contact">
            Contact support
          </Link>
        )}
      </div>
    </section>
  )
}
