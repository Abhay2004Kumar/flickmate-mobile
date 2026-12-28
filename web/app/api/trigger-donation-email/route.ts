import { NextRequest, NextResponse } from 'next/server'
import { stripeServer } from '@/lib/stripe'

/**
 * Manual donation email trigger for testing
 * POST /api/trigger-donation-email
 * Body: { paymentIntentId: "pi_xxx" }
 */
export async function POST(request: NextRequest) {
  try {
    const { paymentIntentId } = await request.json()
    
    if (!paymentIntentId) {
      return NextResponse.json({
        error: 'Payment Intent ID is required'
      }, { status: 400 })
    }
    
    console.log('🔧 Manual trigger: Fetching payment intent:', paymentIntentId)
    
    // Fetch the payment intent from Stripe
    const paymentIntent = await stripeServer().paymentIntents.retrieve(paymentIntentId)
    
    console.log('📋 Retrieved Payment Intent:')
    console.log('   - Status:', paymentIntent.status)
    console.log('   - Amount:', paymentIntent.amount)
    console.log('   - Email:', paymentIntent.receipt_email)
    console.log('   - Metadata:', paymentIntent.metadata)
    
    if (paymentIntent.status !== 'succeeded') {
      return NextResponse.json({
        error: 'Payment Intent has not succeeded yet',
        status: paymentIntent.status
      }, { status: 400 })
    }
    
    // Import email functionality
    const { addSimpleEmailJob } = await import('@/lib/simple-email-queue')
    const { sendDonationEmail } = await import('@/lib/email-service')
    
    // Process like the webhook would
    const donorEmail = paymentIntent.metadata?.donorEmail || paymentIntent.receipt_email
    const donorName = paymentIntent.metadata?.donorName || 'Anonymous'
    const donationAmount = paymentIntent.amount / 100
    const timestamp = new Date().toISOString()
    
    console.log('📧 Processing donation email:')
    console.log(`   - Email: ${donorEmail}`)
    console.log(`   - Name: ${donorName}`)
    console.log(`   - Amount: ₹${donationAmount}`)
    
    if (!donorEmail) {
      return NextResponse.json({
        error: 'No donor email found in payment intent',
        paymentIntent: {
          id: paymentIntent.id,
          receipt_email: paymentIntent.receipt_email,
          metadata: paymentIntent.metadata
        }
      }, { status: 400 })
    }
    
    const emailData = {
      donorName,
      donorEmail,
      amount: donationAmount,
      transactionId: paymentIntent.id,
      timestamp
    }
    
    // Try to send email
    let emailSent = false
    
    try {
      const queued = await addSimpleEmailJob(emailData)
      if (queued) {
        console.log('✅ Email queued successfully')
        emailSent = true
      }
    } catch (error) {
      console.warn('⚠️ Queue failed, trying direct send:', error)
    }
    
    if (!emailSent) {
      try {
        const directSent = await sendDonationEmail(emailData)
        if (directSent) {
          console.log('✅ Email sent directly')
          emailSent = true
        }
      } catch (error) {
        console.error('❌ Direct email failed:', error)
      }
    }
    
    return NextResponse.json({
      success: emailSent,
      message: emailSent ? 'Donation email sent successfully!' : 'Failed to send donation email',
      paymentIntent: {
        id: paymentIntent.id,
        amount: paymentIntent.amount,
        status: paymentIntent.status,
        receipt_email: paymentIntent.receipt_email,
        metadata: paymentIntent.metadata
      },
      emailData,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('❌ Manual trigger error:', error)
    return NextResponse.json({
      error: 'Failed to process manual trigger',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}