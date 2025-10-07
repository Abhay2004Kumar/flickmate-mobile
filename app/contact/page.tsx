'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Mail, 
  Phone, 
  MessageCircle, 
  MapPin, 
  Clock, 
  Send,
  Twitter,
  Github,
  Linkedin,
  Globe,
  HelpCircle,
  Bug,
  Star,
  Users
} from 'lucide-react'

const contactMethods = [
  {
    icon: Mail,
    title: 'Email Support',
    description: 'Get help via email',
    contact: 'abhay220504.business@gmail.com',
    response: '24-48 hours',
    color: 'from-blue-600 to-purple-600'
  },
  {
    icon: MessageCircle,
    title: 'Live Chat',
    description: 'Chat with our team',
    contact: 'Available 24/7',
    response: 'Instant response',
    color: 'from-green-600 to-blue-600'
  },
  {
    icon: Phone,
    title: 'Phone Support',
    description: 'Call us directly',
    contact: '+1 (555) 123-4567',
    response: 'Mon-Fri 9AM-6PM EST',
    color: 'from-purple-600 to-pink-600'
  }
]

const inquiryTypes = [
  { value: 'general', label: 'General Question', icon: HelpCircle },
  { value: 'bug', label: 'Bug Report', icon: Bug },
  { value: 'feature', label: 'Feature Request', icon: Star },
  { value: 'partnership', label: 'Partnership', icon: Users }
]

const socialLinks = [
  { icon: Twitter, name: 'Twitter', url: '#', handle: '@FlickMate' },
  { icon: Github, name: 'GitHub', url: '#', handle: 'flickmate' },
  { icon: Linkedin, name: 'LinkedIn', url: '#', handle: 'FlickMate' }
]

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    type: 'general'
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        setSubmitted(true)
        // Reset form after 5 seconds
        setTimeout(() => {
          setSubmitted(false)
          setFormData({
            name: '',
            email: '',
            subject: '',
            message: '',
            type: 'general'
          })
        }, 5000)
      } else {
        setError(data.error || 'Something went wrong. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-6 sm:py-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="flex justify-center mb-4 sm:mb-6">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-3 sm:p-4 rounded-full">
              <Mail className="w-8 h-8 sm:w-12 sm:h-12 text-white" />
            </div>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-3 sm:mb-4 px-2">
            Contact Us
          </h1>
          <p className="text-lg sm:text-xl text-gray-300 mb-6 sm:mb-8 max-w-2xl mx-auto px-2">
            Have a question, suggestion, or just want to say hello? We&apos;d love to hear from you!
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 sm:gap-8 max-w-7xl mx-auto">
          {/* Contact Methods */}
          <div className="lg:col-span-1 space-y-4 sm:space-y-6 order-2 lg:order-1">
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-4 sm:mb-6 px-2 lg:px-0">Get In Touch</h2>
            
            {contactMethods.map((method, index) => {
              const Icon = method.icon
              return (
                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-xl hover:bg-white/10 transition-colors mx-2 lg:mx-0">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className={`bg-gradient-to-r ${method.color} p-2 sm:p-3 rounded-lg flex-shrink-0`}>
                        <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-white mb-1 text-sm sm:text-base">{method.title}</h3>
                        <p className="text-gray-400 text-xs sm:text-sm mb-2">{method.description}</p>
                        <p className="text-white font-medium text-sm sm:text-base break-words">{method.contact}</p>
                        <p className="text-gray-400 text-xs mt-1">{method.response}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}

            {/* Office Info */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-xl mx-2 lg:mx-0">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="bg-gradient-to-r from-orange-600 to-red-600 p-2 sm:p-3 rounded-lg flex-shrink-0">
                    <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white mb-1 text-sm sm:text-base">Our Office</h3>
                    <p className="text-gray-400 text-xs sm:text-sm mb-2">Visit us in person</p>
                    <p className="text-white font-medium text-sm sm:text-base">
                      123 Entertainment Blvd<br />
                      Los Angeles, CA 90210<br />
                      United States
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Business Hours */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-xl mx-2 lg:mx-0">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="bg-gradient-to-r from-teal-600 to-green-600 p-2 sm:p-3 rounded-lg flex-shrink-0">
                    <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white mb-2 text-sm sm:text-base">Business Hours</h3>
                    <div className="text-xs sm:text-sm space-y-1">
                      <div className="flex justify-between text-gray-300">
                        <span>Monday - Friday:</span>
                        <span className="text-right">9:00 AM - 6:00 PM EST</span>
                      </div>
                      <div className="flex justify-between text-gray-300">
                        <span>Saturday:</span>
                        <span className="text-right">10:00 AM - 4:00 PM EST</span>
                      </div>
                      <div className="flex justify-between text-gray-300">
                        <span>Sunday:</span>
                        <span className="text-right">Closed</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Social Media */}
            <Card className="bg-white/5 border-white/10 backdrop-blur-xl mx-2 lg:mx-0">
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="text-white flex items-center gap-2 text-sm sm:text-base">
                  <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
                  Follow Us
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 sm:space-y-3">
                  {socialLinks.map((social, index) => {
                    const Icon = social.icon
                    return (
                      <a
                        key={index}
                        href={social.url}
                        className="flex items-center gap-3 p-2 sm:p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors touch-manipulation"
                      >
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="text-white font-medium text-sm sm:text-base">{social.name}</div>
                          <div className="text-gray-400 text-xs sm:text-sm">{social.handle}</div>
                        </div>
                      </a>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2 order-1 lg:order-2">
            <Card className="bg-white/5 border-white/10 backdrop-blur-xl mx-2 lg:mx-0">
              <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-xl sm:text-2xl text-white">Send us a Message</CardTitle>
                <p className="text-gray-400 text-sm sm:text-base">
                  Fill out the form below and we&apos;ll get back to you as soon as possible.
                </p>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                {submitted ? (
                  <div className="text-center py-8 sm:py-12">
                    <div className="bg-gradient-to-r from-green-600 to-blue-600 p-3 sm:p-4 rounded-full w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 flex items-center justify-center">
                      <Send className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                    </div>
                    <h3 className="text-lg sm:text-2xl font-bold text-white mb-2 px-2">Message Sent Successfully! 🎉</h3>
                    <p className="text-gray-400 mb-4 text-sm sm:text-base px-2">
                      Thank you for reaching out. We&apos;ve sent you a confirmation email and our team will get back to you within 24-48 hours.
                    </p>
                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs sm:text-sm">
                      Check your email for confirmation!
                    </Badge>
                  </div>
                ) : (
                  <div>
                    {error && (
                      <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-red-400 text-xs sm:text-sm">{error}</p>
                      </div>
                    )}
                  <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                    {/* Inquiry Type */}
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2 sm:mb-3 px-1">
                        What can we help you with?
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                        {inquiryTypes.map((type) => {
                          const Icon = type.icon
                          return (
                            <label
                              key={type.value}
                              className={`flex items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-lg border cursor-pointer transition-colors touch-manipulation ${
                                formData.type === type.value
                                  ? 'bg-purple-600/20 border-purple-500'
                                  : 'bg-white/5 border-white/10 hover:bg-white/10 active:bg-white/15'
                              }`}
                            >
                              <input
                                type="radio"
                                name="type"
                                value={type.value}
                                checked={formData.type === type.value}
                                onChange={handleChange}
                                className="sr-only"
                              />
                              <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0" />
                              <span className="text-white font-medium text-sm sm:text-base">{type.label}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>

                    {/* Name and Email */}
                    <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2 px-1">
                          Full Name *
                        </label>
                        <Input
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          required
                          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 h-11 sm:h-10 text-sm sm:text-base"
                          placeholder="John Doe"
                        />
                      </div>
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2 px-1">
                          Email Address *
                        </label>
                        <Input
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleChange}
                          required
                          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 h-11 sm:h-10 text-sm sm:text-base"
                          placeholder="john@example.com"
                        />
                      </div>
                    </div>

                    {/* Subject */}
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2 px-1">
                        Subject *
                      </label>
                      <Input
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        required
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 h-11 sm:h-10 text-sm sm:text-base"
                        placeholder="Brief description of your inquiry"
                      />
                    </div>

                    {/* Message */}
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2 px-1">
                        Message *
                      </label>
                      <Textarea
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        required
                        rows={5}
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 text-sm sm:text-base resize-none"
                        placeholder="Please provide as much detail as possible..."
                      />
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3 sm:py-4 h-12 sm:h-auto text-sm sm:text-base touch-manipulation"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span className="hidden sm:inline">Sending Message...</span>
                          <span className="sm:hidden">Sending...</span>
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                          <span className="hidden sm:inline">Send Message</span>
                          <span className="sm:hidden">Send</span>
                        </span>
                      )}
                    </Button>
                  </form>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Mobile-specific spacing adjustment */}
        <div className="h-6 sm:hidden"></div>
      </div>
    </div>
  )
}