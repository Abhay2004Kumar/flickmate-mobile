import { NextRequest, NextResponse } from 'next/server'

/**
 * Test complete donation flow without real Stripe webhook
 * POST /api/test-donation
 */
export async function POST(request: NextRequest) {
  try {
    const { email, name, amount } = await request.json()
    
    console.log('🧪 Testing complete donation flow...')
    console.log(`📧 Email: ${email}`)
    console.log(`👤 Name: ${name}`)
    console.log(`💰 Amount: ₹${amount}`)
    
    // Simulate what the webhook receives
    const mockPaymentIntent = {
      id: `pi_test_${Date.now()}`,
      amount: amount * 100, // Convert to paisa
      receipt_email: email,
      metadata: {
        donorEmail: email,
        donorName: name,
        type: 'donation',
        platform: 'FlickMate',
        donationAmount: `₹${amount}`
      }
    }
    
    console.log('🎭 Mock PaymentIntent:', mockPaymentIntent)
    
    // Import the webhook handler
    // const webhookModule = await import('@/app/api/payments/webhook/route')
    
    // Call the handlePaymentSuccess function directly
    // We need to extract it from the module or recreate the logic
    const { addSimpleEmailJob } = await import('@/lib/simple-email-queue')
    const { sendDonationEmail } = await import('@/lib/email-service')
    
    // Recreate handlePaymentSuccess logic
    const donorEmail = mockPaymentIntent.metadata?.donorEmail || mockPaymentIntent.receipt_email
    const donorName = mockPaymentIntent.metadata?.donorName || 'Anonymous'
    const donationAmount = mockPaymentIntent.amount / 100
    const timestamp = new Date().toISOString()
    
    console.log('🎉 Processing mock donation...')
    console.log(`💰 Amount: ₹${donationAmount}`)
    console.log(`👤 Donor: ${donorName} (${donorEmail})`)
    
    if (donorEmail) {
      const emailData = {
        donorName: donorName,
        donorEmail: donorEmail,
        amount: donationAmount,
        transactionId: mockPaymentIntent.id,
        timestamp: timestamp
      }
      
      // Try the same multi-tier approach as the webhook
      let emailSent = false
      
      // Try simple queue first
      try {
        const simpleQueued = await addSimpleEmailJob(emailData)
        if (simpleQueued) {
          console.log('📨 Thank you email job added to simple queue')
          emailSent = true
        }
      } catch (error) {
        console.warn('⚠️ Simple queue failed:', error)
      }
      
      // Try direct email if queue failed
      if (!emailSent) {
        try {
          const directSent = await sendDonationEmail(emailData)
          if (directSent) {
            console.log('✅ Thank you email sent directly')
            emailSent = true
          }
        } catch (error) {
          console.error('❌ Direct email failed:', error)
        }
      }
      
      return NextResponse.json({
        success: emailSent,
        message: emailSent ? 'Test donation processed and email sent!' : 'Test donation processed but email failed',
        paymentIntent: mockPaymentIntent,
        emailData,
        timestamp: new Date().toISOString()
      })
    } else {
      return NextResponse.json({
        success: false,
        message: 'No donor email provided',
        paymentIntent: mockPaymentIntent
      }, { status: 400 })
    }
    
  } catch (error) {
    console.error('❌ Test donation error:', error)
    return NextResponse.json({
      error: 'Test donation failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}