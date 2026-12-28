import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'

// Email templates
const createInternalEmailTemplate = (data: {
  name: string
  email: string
  subject: string
  message: string
  type: string
}) => {
  const typeLabels = {
    general: 'General Question',
    bug: 'Bug Report',
    feature: 'Feature Request',
    partnership: 'Partnership'
  }

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Contact Form Submission - FlickMate</title>
        <style>
          body { 
            font-family: -webkit-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0; 
            padding: 0; 
            background-color: #f4f4f4;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
          }
          .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white; 
            border-radius: 10px; 
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 20px; 
            text-align: center; 
          }
          .header h1 {
            margin: 0 0 10px 0;
            font-size: 24px;
            font-weight: 600;
          }
          .header p {
            margin: 0 0 10px 0;
            font-size: 16px;
            opacity: 0.9;
          }
          .badge { 
            display: inline-block; 
            background: rgba(255,255,255,0.2); 
            padding: 8px 16px; 
            border-radius: 20px; 
            font-size: 14px; 
            font-weight: 500;
            margin: 0;
          }
          .content {
            padding: 20px;
          }
          .field { 
            margin-bottom: 20px; 
          }
          .field-label { 
            font-weight: 600; 
            color: #555; 
            margin-bottom: 8px; 
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .field-value { 
            background: #f8f9fa; 
            padding: 15px; 
            border-radius: 8px; 
            border-left: 4px solid #667eea;
            word-wrap: break-word;
            font-size: 16px;
          }
          .message-box { 
            background: #f8f9fa; 
            padding: 20px; 
            border-radius: 8px; 
            border-left: 4px solid #28a745; 
            white-space: pre-wrap;
            word-wrap: break-word;
            font-size: 15px;
            line-height: 1.5;
          }
          .footer { 
            text-align: center; 
            padding: 20px; 
            background: #f8f9fa;
            color: #666; 
            font-size: 13px; 
          }
          .footer p {
            margin: 5px 0;
          }
          
          /* Mobile Responsive Styles */
          @media only screen and (max-width: 600px) {
            .container {
              margin: 10px;
              border-radius: 8px;
            }
            .header {
              padding: 15px;
            }
            .header h1 {
              font-size: 20px;
            }
            .header p {
              font-size: 14px;
            }
            .badge {
              padding: 6px 12px;
              font-size: 12px;
            }
            .content {
              padding: 15px;
            }
            .field {
              margin-bottom: 15px;
            }
            .field-value, .message-box {
              padding: 12px;
              font-size: 14px;
            }
            .footer {
              padding: 15px;
              font-size: 12px;
            }
          }
          
          @media only screen and (max-width: 400px) {
            .container {
              margin: 5px;
            }
            .header {
              padding: 12px;
            }
            .content {
              padding: 12px;
            }
            .field-value, .message-box {
              padding: 10px;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎬 New Contact Submission</h1>
            <p>FlickMate Support Portal</p>
            <div class="badge">${typeLabels[data.type as keyof typeof typeLabels] || 'General'}</div>
          </div>
          
          <div class="content">
            <div class="field">
              <div class="field-label">From:</div>
              <div class="field-value">${data.name} &lt;${data.email}&gt;</div>
            </div>
            
            <div class="field">
              <div class="field-label">Subject:</div>
              <div class="field-value">${data.subject}</div>
            </div>
            
            <div class="field">
              <div class="field-label">Message:</div>
              <div class="message-box">${data.message}</div>
            </div>
          </div>
          
          <div class="footer">
            <p><strong>FlickMate Support System</strong></p>
            <p>Received at ${new Date().toLocaleString('en-US', { 
              timeZone: 'America/New_York',
              dateStyle: 'full',
              timeStyle: 'long'
            })}</p>
          </div>
        </div>
      </body>
    </html>
  `
}

const createAutoResponseTemplate = (name: string) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Thank You for Contacting FlickMate</title>
        <style>
          body { 
            font-family: -webkit-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0; 
            padding: 0; 
            background-color: #f4f4f4;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
          }
          .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white; 
            border-radius: 10px; 
            box-shadow: 0 0 20px rgba(0,0,0,0.1); 
            overflow: hidden; 
          }
          .header { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 30px 20px; 
            text-align: center; 
          }
          .logo { 
            font-size: 28px; 
            font-weight: 700; 
            margin-bottom: 15px; 
            letter-spacing: -0.5px;
          }
          .header h1 {
            margin: 0 0 10px 0;
            font-size: 24px;
            font-weight: 600;
            line-height: 1.3;
          }
          .header p {
            margin: 0;
            font-size: 16px;
            opacity: 0.9;
          }
          .content { 
            padding: 30px 20px; 
          }
          .content p {
            margin: 0 0 20px 0;
            font-size: 16px;
            line-height: 1.6;
          }
          .highlight-box { 
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); 
            color: white; 
            padding: 25px 20px; 
            border-radius: 12px; 
            text-align: center; 
            margin: 25px 0; 
          }
          .highlight-box h3 {
            margin: 0 0 15px 0;
            font-size: 20px;
            font-weight: 600;
          }
          .highlight-box p {
            margin: 0;
            font-size: 15px;
            line-height: 1.5;
          }
          .features { 
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 20px; 
            margin: 25px 0; 
          }
          .feature { 
            text-align: center; 
            padding: 20px 15px; 
            background: #f8f9fa; 
            border-radius: 12px; 
            border: 1px solid #e9ecef;
          }
          .feature-icon { 
            font-size: 32px; 
            margin-bottom: 12px; 
            display: block;
          }
          .feature h4 {
            margin: 0 0 8px 0;
            font-size: 16px;
            font-weight: 600;
            color: #333;
          }
          .feature p {
            margin: 0;
            font-size: 14px;
            color: #666;
            line-height: 1.4;
          }
          .footer { 
            background: #f8f9fa; 
            padding: 25px 20px; 
            text-align: center; 
            color: #666; 
          }
          .footer h4 {
            margin: 0 0 15px 0;
            font-size: 18px;
            color: #333;
            font-weight: 600;
          }
          .footer p {
            margin: 8px 0;
            font-size: 14px;
            line-height: 1.5;
          }

          .cta-button { 
            display: inline-block; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white !important; 
            padding: 16px 32px; 
            text-decoration: none; 
            border-radius: 25px; 
            font-weight: 600; 
            margin: 20px 0;
            font-size: 16px;
            transition: transform 0.2s, box-shadow 0.2s;
          }
          .cta-button:hover {
            transform: translateY(-1px);
            box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
          }
          .divider {
            margin: 25px 0;
            border: none;
            border-top: 1px solid #dee2e6;
          }
          
          /* Mobile Responsive Styles */
          @media only screen and (max-width: 600px) {
            .container {
              margin: 10px;
              border-radius: 8px;
            }
            .header {
              padding: 25px 15px;
            }
            .logo {
              font-size: 24px;
              margin-bottom: 12px;
            }
            .header h1 {
              font-size: 20px;
            }
            .header p {
              font-size: 14px;
            }
            .content {
              padding: 25px 15px;
            }
            .content p {
              font-size: 15px;
            }
            .highlight-box {
              padding: 20px 15px;
              margin: 20px 0;
            }
            .highlight-box h3 {
              font-size: 18px;
            }
            .highlight-box p {
              font-size: 14px;
            }
            .features {
              grid-template-columns: 1fr;
              gap: 15px;
              margin: 20px 0;
            }
            .feature {
              padding: 15px 12px;
            }
            .feature-icon {
              font-size: 28px;
              margin-bottom: 10px;
            }
            .feature h4 {
              font-size: 15px;
            }
            .feature p {
              font-size: 13px;
            }
            .footer {
              padding: 20px 15px;
            }
            .footer h4 {
              font-size: 16px;
              margin-bottom: 12px;
            }

            .cta-button {
              padding: 14px 28px;
              font-size: 15px;
              width: 200px;
              text-align: center;
            }
          }
          
          @media only screen and (max-width: 400px) {
            .container {
              margin: 5px;
            }
            .header {
              padding: 20px 12px;
            }
            .content {
              padding: 20px 12px;
            }
            .highlight-box {
              padding: 15px 12px;
            }
            .footer {
              padding: 15px 12px;
            }

            .cta-button {
              width: 180px;
              padding: 12px 24px;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">🎬 FlickMate</div>
            <h1>Thank You for Reaching Out!</h1>
            <p>We've received your message and we're excited to help</p>
          </div>
          
          <div class="content">
            <p>Hi <strong>${name}</strong>,</p>
            
            <p>Thank you for contacting FlickMate! We've successfully received your message and our team will review it shortly.</p>
            
            <div class="highlight-box">
              <h3>🚀 What happens next?</h3>
              <p>Our support team typically responds within <strong>24-48 hours</strong> during business hours. For urgent matters, we aim to respond even faster!</p>
            </div>
            
            <p>While you wait, here's what you can do:</p>
            
            <div class="features">
              <div class="feature">
                <div class="feature-icon">🎭</div>
                <h4>Explore Movies</h4>
                <p>Discover new films and TV shows</p>
              </div>
              <div class="feature">
                <div class="feature-icon">⭐</div>
                <h4>Rate & Review</h4>
                <p>Share your thoughts on movies</p>
              </div>
              <div class="feature">
                <div class="feature-icon">👥</div>
                <h4>Join Community</h4>
                <p>Connect with fellow movie lovers</p>
              </div>
            </div>
            
            <p>Need immediate help? Check out our <strong>Help Center</strong> for quick answers to common questions, or browse our <strong>Community Forum</strong> where fellow FlickMate users share tips and discussions.</p>
            
            <div style="text-align: center;">
              <a href="https://flickmate-nine.vercel.app/help" class="cta-button">Visit Help Center</a>
            </div>
          </div>
          
          <div class="footer">
            <hr class="divider">
            
            <p><strong>FlickMate Support Team</strong><br>
            📧 abhay220504.business@gmail.com<br>
            🌐 flickmate-nine.vercel.app</p>
            
            <p style="font-size: 12px; color: #999; margin-top: 20px;">
              This is an automated response to confirm receipt of your message. Please do not reply to this email.
              If you need immediate assistance, please contact us through our website.
            </p>
            
            <p style="font-size: 12px; color: #999;">
              © ${new Date().getFullYear()} FlickMate. All rights reserved.
            </p>
          </div>
        </div>
      </body>
    </html>
  `
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, subject, message, type } = body

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      )
    }

    // Create transporter with environment variables
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: parseInt(process.env.EMAIL_SERVER_PORT || '587'),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
    })

    // Verify SMTP connection
    await transporter.verify()

    const formData = { name, email, subject, message, type }

    // Send internal notification email
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: process.env.EMAIL_SERVER_USER, // Send to your business email
      subject: `[FlickMate Contact] ${subject}`,
      html: createInternalEmailTemplate(formData),
      replyTo: email,
    })

    // Send auto-response to user
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'Thank you for contacting FlickMate - We\'ve got your message! 🎬',
      html: createAutoResponseTemplate(name),
    })

    return NextResponse.json(
      { 
        success: true, 
        message: 'Your message has been sent successfully! You should receive a confirmation email shortly.' 
      },
      { status: 200 }
    )

  } catch (error) {
    console.error('Contact form error:', error)
    
    // Return user-friendly error message
    return NextResponse.json(
      { 
        error: 'Sorry, there was an issue sending your message. Please try again later or contact us directly at abhay220504.business@gmail.com.' 
      },
      { status: 500 }
    )
  }
}