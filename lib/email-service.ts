import nodemailer from 'nodemailer'

// Email configuration interface
interface EmailConfig {
  host: string
  port: number
  secure: boolean
  auth: {
    user: string
    pass: string
  }
}

// Donation email data interface
export interface DonationEmailData {
  donorName: string
  donorEmail: string
  amount: number
  transactionId: string
  timestamp: string
}

/**
 * Create email transporter using SMTP
 * This handles the actual email sending mechanism
 */
function createTransporter() {
  const config: EmailConfig = {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASSWORD || '', // App password for Gmail
    },
  }

  return nodemailer.createTransport(config)
}

/**
 * Generate HTML template for donation thank you email
 * This creates a professional-looking email with FlickMate branding
 */
function generateDonationEmailHTML(data: DonationEmailData): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Thank You for Supporting FlickMate!</title>
      <style>
        body { 
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
          line-height: 1.6; 
          color: #333; 
          background-color: #f8f9fa;
          margin: 0;
          padding: 0;
        }
        .container { 
          max-width: 600px; 
          margin: 20px auto; 
          background: white; 
          border-radius: 12px; 
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          overflow: hidden;
        }
        .header { 
          background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); 
          color: white; 
          padding: 30px; 
          text-align: center; 
        }
        .header h1 { 
          margin: 0; 
          font-size: 28px; 
          font-weight: bold;
        }
        .content { 
          padding: 30px; 
        }
        .amount { 
          background: #fef2f2; 
          border: 2px solid #fecaca; 
          border-radius: 8px; 
          padding: 20px; 
          text-align: center; 
          margin: 20px 0; 
        }
        .amount-value { 
          font-size: 36px; 
          font-weight: bold; 
          color: #dc2626; 
          margin: 0;
        }
        .details { 
          background: #f8f9fa; 
          padding: 20px; 
          border-radius: 8px; 
          margin: 20px 0; 
        }
        .detail-row { 
          display: flex; 
          justify-content: space-between; 
          margin: 8px 0; 
          padding: 8px 0;
          border-bottom: 1px solid #e5e7eb;
        }
        .detail-row:last-child {
          border-bottom: none;
        }
        .footer { 
          background: #374151; 
          color: white; 
          padding: 20px; 
          text-align: center; 
          font-size: 14px;
        }
        .heart { 
          color: #dc2626; 
          font-size: 20px;
        }
        @media (max-width: 600px) {
          .container { margin: 10px; }
          .header, .content { padding: 20px; }
          .amount-value { font-size: 28px; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header -->
        <div class="header">
          <h1>🎬 FlickMate</h1>
          <p style="margin: 10px 0 0 0; font-size: 18px;">Thank you for your generous support!</p>
        </div>

        <!-- Content -->
        <div class="content">
          <h2>Dear ${data.donorName},</h2>
          
          <p>We are incredibly grateful for your generous donation to FlickMate! Your support helps us keep our platform free and accessible for movie enthusiasts around the world.</p>

          <!-- Donation Amount -->
          <div class="amount">
            <p style="margin: 0 0 10px 0; font-size: 16px; color: #666;">Your Donation Amount</p>
            <p class="amount-value">₹${data.amount}</p>
          </div>

          <p>Thanks to supporters like you, we can continue to:</p>
          <ul style="color: #555; padding-left: 20px;">
            <li>🎯 Provide personalized movie recommendations</li>
            <li>🎭 Build an amazing community for film lovers</li>
            <li>🚀 Keep FlickMate completely ad-free</li>
            <li>✨ Continuously improve our features and user experience</li>
          </ul>

          <!-- Transaction Details -->
          <div class="details">
            <h3 style="margin-top: 0; color: #374151;">Transaction Details</h3>
            <div class="detail-row">
              <span><strong>Transaction ID:</strong></span>
              <span style="font-family: monospace; background: #e5e7eb; padding: 2px 6px; border-radius: 4px;">${data.transactionId.slice(-8).toUpperCase()}</span>
            </div>
            <div class="detail-row">
              <span><strong>Date & Time:</strong></span>
              <span>${new Date(data.timestamp).toLocaleDateString('en-IN', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</span>
            </div>
            <div class="detail-row">
              <span><strong>Amount:</strong></span>
              <span><strong>₹${data.amount}</strong></span>
            </div>
          </div>

          <p>Your donation has been processed successfully, and you should see the charge on your payment method within 1-2 business days.</p>

          <p style="background: #f0f9ff; border-left: 4px solid #0ea5e9; padding: 15px; border-radius: 4px; margin: 20px 0;">
            <strong>💡 Did you know?</strong> Your contribution helps us serve over 10,000+ movie lovers every month completely free of charge!
          </p>
        </div>

        <!-- Footer -->
        <div class="footer">
          <p style="margin: 0 0 10px 0;">Made with <span class="heart">❤️</span> by the FlickMate Team</p>
          <p style="margin: 0; font-size: 12px; color: #9ca3af;">
            If you have any questions, feel free to contact us at support@flickmate.com
          </p>
        </div>
      </div>
    </body>
    </html>
  `
}

/**
 * Send donation thank you email
 * This is called by the RabbitMQ worker to actually send the email
 */
export async function sendDonationEmail(emailData: DonationEmailData): Promise<boolean> {
  try {
    console.log(`📧 Preparing to send thank you email to ${emailData.donorEmail}`)
    
    const transporter = createTransporter()
    
    // Verify SMTP connection (optional but good for debugging)
    try {
      await transporter.verify()
      console.log('✅ SMTP server connection verified')
    } catch (verifyError) {
      console.warn('⚠️ SMTP verification failed, but will attempt to send anyway:', verifyError)
    }
    
    const mailOptions = {
      from: {
        name: 'FlickMate Team',
        address: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || 'noreply@flickmate.com'
      },
      to: {
        name: emailData.donorName,
        address: emailData.donorEmail
      },
      subject: `🎉 Thank you for supporting FlickMate! (₹${emailData.amount} donation received)`,
      html: generateDonationEmailHTML(emailData),
      // Fallback plain text version
      text: `
Dear ${emailData.donorName},

Thank you for your generous donation of ₹${emailData.amount} to FlickMate!

Your support helps us keep our platform free and accessible for movie enthusiasts around the world.

Transaction Details:
- Transaction ID: ${emailData.transactionId.slice(-8).toUpperCase()}
- Amount: ₹${emailData.amount}
- Date: ${new Date(emailData.timestamp).toLocaleDateString('en-IN')}

Thanks to supporters like you, we can continue providing personalized movie recommendations and building an amazing community for film lovers.

Best regards,
The FlickMate Team

---
If you have any questions, contact us at support@flickmate.com
      `.trim()
    }
    
    // Send the email
    const result = await transporter.sendMail(mailOptions)
    
    console.log('✅ Donation thank you email sent successfully!')
    console.log(`📧 Message ID: ${result.messageId}`)
    console.log(`👤 Sent to: ${emailData.donorName} <${emailData.donorEmail}>`)
    
    return true
    
  } catch (error) {
    console.error('❌ Error sending donation email:', error)
    return false
  }
}

/**
 * Send test email to verify email configuration
 * Useful for testing the email setup
 */
export async function sendTestEmail(recipientEmail: string): Promise<boolean> {
  try {
    const testData: DonationEmailData = {
      donorName: 'Test Donor',
      donorEmail: recipientEmail,
      amount: 100,
      transactionId: 'pi_test_transaction_id_12345',
      timestamp: new Date().toISOString()
    }
    
    return await sendDonationEmail(testData)
  } catch (error) {
    console.error('❌ Error sending test email:', error)
    return false
  }
}