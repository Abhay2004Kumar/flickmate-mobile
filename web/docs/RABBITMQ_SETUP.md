# 🐰 RabbitMQ Email System Setup Guide

This guide explains how to set up the RabbitMQ-based email notification system for FlickMate donations.

## 🎯 System Overview

When a user makes a donation:
1. **Payment succeeds** → Stripe webhook triggered
2. **Webhook handler** → Queues email task to RabbitMQ
3. **Background worker** → Processes email queue and sends thank you email
4. **User receives** → Professional thank you email with donation details

## 🛠️ Setup Instructions

### 1. Install RabbitMQ

#### Option A: Local Installation (Development)

**Windows:**
```bash
# Install using Chocolatey
choco install rabbitmq

# Or download from: https://www.rabbitmq.com/download.html
```

**macOS:**
```bash
# Install using Homebrew
brew install rabbitmq

# Start RabbitMQ
brew services start rabbitmq
```

**Ubuntu/Debian:**
```bash
sudo apt-get install rabbitmq-server
sudo systemctl enable rabbitmq-server
sudo systemctl start rabbitmq-server
```

#### Option B: Docker (Recommended for Development)
```bash
# Run RabbitMQ with management interface
docker run -d --name rabbitmq \
  -p 5672:5672 \
  -p 15672:15672 \
  rabbitmq:3-management

# Access management UI at: http://localhost:15672
# Default login: guest/guest
```

#### Option C: Cloud Services (Production)
- **CloudAMQP**: https://cloudamqp.com (Free tier available)
- **Amazon MQ**: AWS managed RabbitMQ
- **RabbitMQ on DigitalOcean**: Managed service

### 2. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and configure:

```env
# RabbitMQ Configuration
RABBITMQ_URL=amqp://localhost:5672

# Email Configuration (Gmail Example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-gmail@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM_EMAIL=noreply@flickmate.com
```

### 3. Gmail App Password Setup

1. **Enable 2-Factor Authentication** on your Google account
2. **Generate App Password**:
   - Go to Google Account Settings
   - Security → 2-Step Verification
   - App Passwords → Generate new password
   - Use this password in `SMTP_PASSWORD`

### 4. Alternative Email Services

#### SendGrid (Recommended for Production)
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
```

#### Mailgun
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=your-mailgun-username
SMTP_PASSWORD=your-mailgun-password
```

#### Mailtrap (Testing)
```env
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your-mailtrap-username
SMTP_PASSWORD=your-mailtrap-password
```

## 🧪 Testing the System

### 1. Check Service Health
```bash
# Check if services are running
curl http://localhost:3000/api/health/services
```

### 2. Send Test Email
```bash
# Send test email
curl -X POST http://localhost:3000/api/health/services \
  -H "Content-Type: application/json" \
  -d '{"email":"your-test-email@example.com"}'
```

### 3. Test Donation Flow
1. Go to your FlickMate site
2. Click "Support Us" button
3. Fill in email and donation amount
4. Use Stripe test card: `4242424242424242`
5. Complete payment
6. Check your email for thank you message

## 📊 Monitoring & Logs

### RabbitMQ Management Interface
- **URL**: http://localhost:15672 (if using local/Docker)
- **Login**: guest/guest (default)
- **Monitor**: Queue lengths, message rates, connections

### Application Logs
```bash
# Check Next.js logs for email processing
npm run dev

# Look for these log messages:
# 🐰 Connecting to RabbitMQ...
# ✅ RabbitMQ connection established
# 📧 Starting email worker...
# 📨 Thank you email queued for background processing
```

## 🚨 Troubleshooting

### RabbitMQ Connection Issues
```bash
# Check if RabbitMQ is running
sudo systemctl status rabbitmq-server

# Check logs
sudo journalctl -u rabbitmq-server

# Restart service
sudo systemctl restart rabbitmq-server
```

### Email Delivery Issues
1. **Check SMTP credentials** in `.env.local`
2. **Verify app password** (for Gmail)
3. **Check spam folder** for test emails
4. **Try different email service** (Mailtrap for testing)

### Queue Monitoring
```bash
# List queues
sudo rabbitmqctl list_queues

# Check queue contents
sudo rabbitmqctl list_queues name messages_ready messages_unacknowledged
```

## 🔒 Security Considerations

### Production Setup
1. **Use managed RabbitMQ service** (CloudAMQP, Amazon MQ)
2. **Configure authentication** for RabbitMQ
3. **Use environment variables** for all credentials
4. **Enable SSL/TLS** for SMTP connections
5. **Use dedicated email service** (SendGrid, Mailgun)
6. **Monitor queue sizes** and set up alerts

### Environment Variables Security
```env
# Production example
RABBITMQ_URL=amqps://username:password@your-rabbitmq-host.com:5671/vhost
SMTP_HOST=smtp.sendgrid.net
SMTP_USER=apikey
SMTP_PASSWORD=SG.your-sendgrid-api-key
```

## 📈 Scaling Considerations

### High Volume Handling
1. **Multiple workers**: Scale email workers horizontally
2. **Queue partitioning**: Use different queues for different email types
3. **Rate limiting**: Implement rate limiting for email sending
4. **Dead letter queues**: Handle failed email deliveries
5. **Monitoring**: Set up proper monitoring and alerting

### Performance Optimization
1. **Connection pooling**: Reuse SMTP connections
2. **Batch processing**: Process multiple emails together
3. **Async processing**: Ensure all email sending is asynchronous
4. **Resource monitoring**: Monitor memory and CPU usage

## 🎉 Success!

If everything is working correctly, you should see:
- ✅ Donations complete instantly (no email delay)
- ✅ Thank you emails arrive within seconds
- ✅ Professional HTML emails with FlickMate branding
- ✅ Robust error handling and retry logic
- ✅ Easy monitoring and debugging

Your FlickMate donation system now has professional-grade email notifications powered by RabbitMQ! 🚀