'use client'

import React, { useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
// import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Heart,  CreditCard, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

interface PaymentFormProps {
  onSuccess?: () => void
}

function PaymentForm({ onSuccess }: PaymentFormProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [loading, setLoading] = useState(false)
  const [amount, setAmount] = useState(50)
  const [customAmount, setCustomAmount] = useState('')

  const predefinedAmounts = [50, 100, 250, 500, 1000]

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!stripe || !elements) {
      return
    }

    setLoading(true)

    try {
      const cardElement = elements.getElement(CardElement)
      if (!cardElement) {
        throw new Error('Card element not found')
      }

      // Create payment intent
      const response = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round((customAmount ? parseFloat(customAmount) : amount) * 100), // Convert to paisa for INR
          currency: 'inr',
          type: 'donation',
        }),
      })

      const { clientSecret } = await response.json()

      // Confirm payment
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
        },
      })

      if (error) {
        toast.error(`Payment failed: ${error.message}`)
      } else if (paymentIntent?.status === 'succeeded') {
        toast.success('Payment successful! Thank you for your support!')
        onSuccess?.()
      }
    } catch (error) {
      console.error('Payment error:', error)
      toast.error('Payment failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <Label className="text-sm font-medium">Choose amount</Label>
        <div className="grid grid-cols-3 gap-2">
          {predefinedAmounts.map((preset) => (
            <Button
              key={preset}
              type="button"
              variant={amount === preset ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setAmount(preset)
                setCustomAmount('')
              }}
              className="text-sm"
            >
              ₹{preset}
            </Button>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="custom-amount" className="text-sm">Custom amount</Label>
          <Input
            id="custom-amount"
            type="number"
            placeholder="Enter amount"
            value={customAmount}
            onChange={(e) => {
              setCustomAmount(e.target.value)
              setAmount(0)
            }}
            min="50"
            step="1"
          />
        </div>
      </div>

      <Separator />

      <div className="space-y-4">
        <Label className="text-sm font-medium">Payment details</Label>
        <div className="p-4 border rounded-lg">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: '16px',
                  color: '#424770',
                  '::placeholder': {
                    color: '#aab7c4',
                  },
                },
              },
            }}
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={!stripe || loading}
        className="w-full"
        size="lg"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4 mr-2" />
            Donate ₹{customAmount || amount}
          </>
        )}
      </Button>
    </form>
  )
}

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
}

export function PaymentModal({ isOpen, onClose }: PaymentModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <Card className="relative z-10 w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-flickmate-red/10 flex items-center justify-center mb-4">
            <Heart className="w-6 h-6 text-flickmate-red" />
          </div>
          <CardTitle>
            Support FlickMate
          </CardTitle>
          <CardDescription>
            Help us keep FlickMate free and amazing for everyone
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Elements stripe={stripePromise}>
            <PaymentForm 
              onSuccess={onClose}
            />
          </Elements>
        </CardContent>
      </Card>
    </div>
  )
}

export function DonationButton() {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <Button
        onClick={() => setShowModal(true)}
        variant="outline"
        size="sm"
        className="text-flickmate-red border-flickmate-red hover:bg-flickmate-red hover:text-white"
      >
        <Heart className="w-4 h-4 mr-2" />
        Donate
      </Button>
      <PaymentModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </>
  )
}

// Premium functionality removed - keeping only donations