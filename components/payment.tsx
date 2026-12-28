'use client'
import { useState, useRef } from 'react'
import { Heart, LoaderCircle, LockKeyhole, ArrowUpRight } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog'

const presets = [50, 100, 250, 500, 1000]
function PaymentForm() {
  const [preset, select] = useState(50)
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const amount = Number(custom || preset)
  async function donate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setError('')
    if (!Number.isSafeInteger(amount) || amount < 50 || amount > 999999) {
      setError('Choose a whole amount from ₹50 to ₹999,999.')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amount * 100,
          testMode: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith('pk_test_'),
          donorEmail: String(data.get('email')).trim(),
          donorName: String(data.get('name')).trim(),
        }),
        signal: AbortSignal.timeout(25000),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Checkout is unavailable. Please try again.')
        return
      }
      const next = new URL(result.url)
      if (next.origin !== 'https://checkout.stripe.com') throw Error()
      window.location.assign(next.href)
    } catch {
      setError('Could not reach checkout. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="donation-form" onSubmit={donate}>
      <fieldset disabled={busy}>
        <legend>Choose an amount</legend>
        <div className="donation-amounts">
          {presets.map((value) => (
            <button
              className="chip"
              type="button"
              key={value}
              aria-pressed={!custom && preset === value}
              onClick={() => {
                select(value)
                setCustom('')
                setError('')
              }}
            >
              ₹{value}
            </button>
          ))}
        </div>
        <label>
          Custom amount <small>₹50 minimum</small>
          <input
            type="number"
            min="50"
            max="999999"
            step="1"
            inputMode="numeric"
            placeholder="Amount in rupees"
            className="field"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
        </label>
        <label>
          Name <small>Optional</small>
          <input name="name" maxLength={80} autoComplete="name" placeholder="Your name" className="field" />
        </label>
        <label>
          Email for receipt
          <input
            name="email"
            required
            type="email"
            autoComplete="email"
            maxLength={254}
            placeholder="you@example.com"
            className="field"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        )}
        <button className="act hot w-full" type="submit">
          {busy ? (
            <>
              <LoaderCircle className="animate-spin" />
              Opening checkout…
            </>
          ) : (
            <>
              Donate ₹{amount.toLocaleString('en-IN')} <ArrowUpRight />
            </>
          )}
        </button>
        <p className="subtitle text-xs flex items-center justify-center gap-2">
          <LockKeyhole size={14} />
          {process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith('pk_test_')
            ? 'Stripe test mode · No real charge'
            : 'One-time donation through Stripe'}
        </p>
      </fieldset>
    </form>
  )
}

export function PaymentModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        className="review-modal donation-modal"
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          heading.current?.focus()
        }}
      >
        <header>
          <p className="kicker mb-3">
            <Heart size={16} fill="currentColor" />
            Support us
          </p>
          <DialogTitle ref={heading} tabIndex={-1} className="section-title outline-none">
            Support FlickMate
          </DialogTitle>
          <DialogDescription className="subtitle mt-2">
            Help keep movie discovery free for everyone.
          </DialogDescription>
        </header>
        <PaymentForm />
      </DialogContent>
    </Dialog>
  )
}
export function DonationButton() {
  const [open, set] = useState(false)
  return (
    <>
      <button type="button" className="act" onClick={() => set(true)}>
        <Heart className="text-rose-400" />
        Support Us
      </button>
      <PaymentModal isOpen={open} onClose={() => set(false)} />
    </>
  )
}
