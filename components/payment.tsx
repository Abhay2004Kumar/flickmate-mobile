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
import { Heart, CreditCard, Loader2, CheckCircle, Mail, User, IndianRupee, X } from 'lucide-react'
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
  const [email, setEmail] = useState('')
  const [donorName, setDonorName] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [successDetails, setSuccessDetails] = useState<{amount: number, id: string} | null>(null)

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
          donorEmail: email,
          donorName: donorName || 'Anonymous',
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
        const donationAmount = customAmount ? parseFloat(customAmount) : amount
        setSuccessDetails({ amount: donationAmount, id: paymentIntent.id })
        setPaymentSuccess(true)
        
        toast.success('🎉 Payment successful! Thank you for your generous support!', {
          duration: 5000,
          description: `Your donation of ₹${donationAmount} helps keep FlickMate free for everyone.`
        })
        
        // Close modal after showing success for a few seconds
        setTimeout(() => {
          onSuccess?.()
        }, 3000)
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
      {!paymentSuccess ? (
        <>
          {/* Donor Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-flickmate-red" />
              <Label className="text-sm font-semibold text-gray-700">Your Information</Label>
            </div>
            <div className="space-y-3">
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Your name (optional)"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="pl-10 h-12 border-gray-200 focus:border-flickmate-red focus:ring-flickmate-red"
                />
              </div>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="email"
                  placeholder="Email address (required for receipt)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-10 h-12 border-gray-200 focus:border-flickmate-red focus:ring-flickmate-red"
                />
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-flickmate-red" />
              <Label className="text-sm font-semibold text-gray-700">Choose Amount</Label>
            </div>
            
            {/* Predefined amounts - responsive grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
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
                  className={`h-12 text-sm font-medium transition-all duration-200 ${
                    amount === preset 
                      ? 'bg-flickmate-red hover:bg-flickmate-red/90 text-white shadow-md' 
                      : 'hover:border-flickmate-red hover:text-flickmate-red'
                  }`}
                >
                  ₹{preset}
                </Button>
              ))}
            </div>
            
            {/* Custom amount input */}
            <div className="space-y-2">
              <Label htmlFor="custom-amount" className="text-xs font-medium text-gray-600">
                Or enter a custom amount (minimum ₹50)
              </Label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="custom-amount"
                  type="number"
                  placeholder="Enter custom amount"
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value)
                    setAmount(0)
                  }}
                  min="50"
                  step="1"
                  className="pl-10 h-12 border-gray-200 focus:border-flickmate-red focus:ring-flickmate-red"
                />
              </div>
            </div>
          </div>

      <Separator />

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-flickmate-red" />
              <Label className="text-sm font-semibold text-gray-700">Payment Details</Label>
            </div>
            <div className="p-4 border-2 border-gray-200 rounded-xl hover:border-flickmate-red/30 transition-colors duration-200 bg-gray-50/50">
              <CardElement
                options={{
                  style: {
                    base: {
                      fontSize: '16px',
                      color: '#374151',
                      fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                      '::placeholder': {
                        color: '#9CA3AF',
                      },
                      iconColor: '#DC2626',
                    },
                    invalid: {
                      color: '#DC2626',
                      iconColor: '#DC2626',
                    },
                  },
                }}
              />
            </div>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              Your payment is secured by Stripe with 256-bit SSL encryption
            </p>
          </div>

          <Button
            type="submit"
            disabled={!stripe || loading || !email.trim()}
            className="w-full h-12 bg-flickmate-red hover:bg-flickmate-red/90 text-white font-semibold text-base shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                <span>Processing Payment...</span>
              </>
            ) : (
              <>
                <Heart className="w-5 h-5 mr-2" />
                <span>Donate ₹{customAmount || amount}</span>
              </>
            )}
          </Button>
          
          {/* Additional info */}
          <div className="text-center">
            <p className="text-xs text-gray-500">
              By donating, you agree to our terms and help keep FlickMate free for everyone
            </p>
          </div>
        </>
      ) : (
        // Success Screen
        <div className="text-center space-y-6 py-6 sm:py-8">
          {/* Success Animation */}
          <div className="relative">
            <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-r from-green-400 to-green-600 flex items-center justify-center shadow-lg animate-pulse">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-6 h-6 bg-flickmate-red rounded-full flex items-center justify-center">
              <Heart className="w-3 h-3 text-white fill-current" />
            </div>
          </div>
          
          {/* Success Message */}
          <div className="space-y-3">
            <h3 className="text-2xl font-bold text-green-700">Payment Successful!</h3>
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-green-800 font-medium">
                Your generous donation of 
                <span className="text-2xl font-bold text-green-600 mx-1">₹{successDetails?.amount}</span>
                has been received successfully.
              </p>
            </div>
            {donorName && (
              <p className="text-gray-600 text-lg">
                Thank you, <span className="font-semibold text-flickmate-red">{donorName}</span>, for supporting FlickMate!
              </p>
            )}
          </div>
          
          {/* Transaction Details */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">Transaction Details</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Transaction ID:</span>
                <span className="font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded">
                  {successDetails?.id.slice(-8).toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Email Receipt:</span>
                <span className="text-gray-900 truncate max-w-[150px] sm:max-w-none">{email}</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-green-600 bg-green-50 p-2 rounded-lg">
              <Mail className="w-3 h-3" />
              <span>Confirmation email sent successfully</span>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="space-y-2">
            <Button 
              onClick={() => onSuccess?.()} 
              className="w-full h-12 bg-flickmate-red hover:bg-flickmate-red/90 text-white font-semibold"
            >
              <CheckCircle className="w-5 h-5 mr-2" />
              Done
            </Button>
            <p className="text-xs text-gray-500">
              Your support helps us keep FlickMate free and ad-free for movie lovers worldwide! 🎬
            </p>
          </div>
        </div>
      )}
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />
      
      {/* Modal */}
      <Card className="relative z-10 w-full max-w-lg mx-auto max-h-[90vh] overflow-y-auto shadow-2xl border-0">
        {/* Header */}
        <CardHeader className="relative text-center pb-4">
          {/* Close button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="absolute right-2 top-2 h-8 w-8 p-0 hover:bg-gray-100"
          >
            <X className="w-4 h-4" />
          </Button>
          
          {/* Icon and title */}
          <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-r from-flickmate-red/10 to-flickmate-red/20 flex items-center justify-center mb-4">
            <Heart className="w-8 h-8 text-flickmate-red" />
          </div>
          
          <CardTitle className="text-2xl font-bold text-gray-800">
            Support FlickMate
          </CardTitle>
          <CardDescription className="text-gray-600 text-base mt-2">
            Help us keep FlickMate free and amazing for everyone
          </CardDescription>
        </CardHeader>
        
        {/* Content */}
        <CardContent className="px-6 pb-6">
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
        className="text-flickmate-red border-2 border-flickmate-red hover:bg-flickmate-red hover:text-white transition-all duration-200 shadow-sm hover:shadow-md font-medium w-full sm:w-auto"
      >
        <Heart className="w-4 h-4 mr-2 fill-current" />
        <span>Support Us</span>
      </Button>
      <PaymentModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </>
  )
}

// Premium functionality removed - keeping only donations