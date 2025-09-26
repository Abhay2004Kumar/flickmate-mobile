'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  FileText, 
  Scale, 
  Users, 
  Shield, 
  AlertTriangle,
  CheckCircle,
  Calendar,
  Gavel,
  UserX,
  Globe,
  Mail
} from 'lucide-react'

const termsSections = [
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    icon: CheckCircle,
    content: [
      'By accessing and using FlickMate, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.',
      'If you do not agree with any part of these terms, you must not use our service.',
      'These terms constitute a legally binding agreement between you and FlickMate.',
      'We may modify these terms at any time, and your continued use constitutes acceptance of any changes.'
    ]
  },
  {
    id: 'service-description',
    title: 'Service Description',
    icon: Globe,
    content: [
      'FlickMate is a platform for discovering, rating, reviewing, and discussing movies and TV shows.',
      'We provide personalized recommendations based on your preferences and viewing history.',
      'Our service includes community features such as discussions, polls, and social interactions.',
      'We reserve the right to modify, suspend, or discontinue any aspect of our service at any time.'
    ]
  },
  {
    id: 'user-accounts',
    title: 'User Accounts and Registration',
    icon: Users,
    content: [
      'You must be at least 13 years old to create an account on FlickMate.',
      'You are responsible for maintaining the security and confidentiality of your account credentials.',
      'You must provide accurate and complete information when creating your account.',
      'You are solely responsible for all activities that occur under your account.',
      'You must notify us immediately of any unauthorized use of your account.'
    ]
  },
  {
    id: 'user-conduct',
    title: 'User Conduct and Content',
    icon: Shield,
    content: [
      'You agree not to post content that is illegal, harmful, threatening, abusive, or discriminatory.',
      'All reviews, comments, and discussions must be respectful and constructive.',
      'You may not impersonate others or create fake accounts.',
      'Spam, promotional content, and commercial solicitation are prohibited.',
      'You retain ownership of content you create, but grant us a license to use it in connection with our service.',
      'We reserve the right to remove content that violates these terms or our community guidelines.'
    ]
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual Property Rights',
    icon: Scale,
    content: [
      'FlickMate and its content, features, and functionality are owned by us and protected by copyright and other intellectual property laws.',
      'Movie and TV show data, images, and information are provided under appropriate licenses from third-party sources.',
      'You may not copy, modify, distribute, or create derivative works of our content without permission.',
      'User-generated content remains the property of the user, subject to the license granted to us.',
      'We respect intellectual property rights and will respond to valid DMCA takedown notices.'
    ]
  },
  {
    id: 'privacy-data',
    title: 'Privacy and Data Protection',
    icon: Shield,
    content: [
      'Our collection and use of personal information is governed by our Privacy Policy.',
      'You consent to the collection, use, and sharing of your information as described in our Privacy Policy.',
      'We implement appropriate security measures to protect your personal information.',
      'You have rights regarding your personal data, including access, correction, and deletion rights.',
      'We comply with applicable data protection laws, including GDPR and CCPA.'
    ]
  },
  {
    id: 'prohibited-activities',
    title: 'Prohibited Activities',
    icon: UserX,
    content: [
      'Attempting to gain unauthorized access to our systems or other users\' accounts.',
      'Using automated tools, bots, or scripts to access or interact with our service.',
      'Reverse engineering, decompiling, or attempting to extract source code.',
      'Collecting or harvesting user information without consent.',
      'Engaging in any activity that could harm, disable, or impair our service.',
      'Violating any applicable laws or regulations while using our service.'
    ]
  },
  {
    id: 'termination',
    title: 'Account Termination',
    icon: AlertTriangle,
    content: [
      'We may suspend or terminate your account at any time for violations of these terms.',
      'You may delete your account at any time through your account settings.',
      'Upon termination, your right to use our service ceases immediately.',
      'We may retain certain information as required by law or for legitimate business purposes.',
      'Sections of these terms that by their nature should survive termination will remain in effect.'
    ]
  },
  {
    id: 'disclaimers',
    title: 'Disclaimers and Limitations',
    icon: AlertTriangle,
    content: [
      'FlickMate is provided "as is" without warranties of any kind, express or implied.',
      'We do not guarantee the accuracy, completeness, or reliability of content on our platform.',
      'We are not liable for any direct, indirect, incidental, or consequential damages.',
      'Our liability is limited to the maximum extent permitted by applicable law.',
      'Third-party content and links are provided for convenience and we are not responsible for their accuracy.'
    ]
  },
  {
    id: 'governing-law',
    title: 'Governing Law and Disputes',
    icon: Gavel,
    content: [
      'These terms are governed by the laws of [Jurisdiction], without regard to conflict of law principles.',
      'Any disputes will be resolved through binding arbitration in accordance with [Arbitration Rules].',
      'You waive any right to participate in class-action lawsuits or class-wide arbitrations.',
      'If any provision of these terms is found to be unenforceable, the remaining provisions will remain in effect.',
      'These terms constitute the entire agreement between you and FlickMate regarding our service.'
    ]
  }
]

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 rounded-full">
              <FileText className="w-12 h-12 text-white" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Terms of Service
          </h1>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            These terms govern your use of FlickMate. Please read them carefully before using our service.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
              <Calendar className="w-4 h-4 mr-2" />
              Effective: December 1, 2024
            </Badge>
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
              <CheckCircle className="w-4 h-4 mr-2" />
              Version 2.1
            </Badge>
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              <Scale className="w-4 h-4 mr-2" />
              Legally Binding
            </Badge>
          </div>
        </div>

        {/* Important Notice */}
        <Card className="max-w-4xl mx-auto mb-12 bg-gradient-to-r from-amber-600/20 to-orange-600/20 border-amber-500/30 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-amber-400" />
              Important Notice
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 mb-4">
              <strong className="text-white">By using FlickMate, you agree to these Terms of Service.</strong> 
              Please take the time to read and understand these terms, as they create a legal agreement between you and FlickMate.
            </p>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-white mb-1">Your Rights</h4>
                  <p className="text-gray-300 text-sm">Use our service, create content, and engage with the community</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 mt-1 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-white mb-1">Your Responsibilities</h4>
                  <p className="text-gray-300 text-sm">Follow community guidelines and respect other users</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Terms Sections */}
        <div className="max-w-4xl mx-auto space-y-8">
          {termsSections.map((section, index) => {
            const Icon = section.icon
            return (
              <Card key={section.id} className="bg-white/5 border-white/10 backdrop-blur-xl">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-3">
                    <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-2 rounded-lg">
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <span className="text-xl">{section.title}</span>
                      <div className="text-sm text-gray-400 font-normal mt-1">
                        Section {index + 1}
                      </div>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {section.content.map((paragraph, paragraphIndex) => (
                      <div key={paragraphIndex} className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-gray-300 leading-relaxed">{paragraph}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Contact Information */}
        <Card className="max-w-2xl mx-auto mt-12 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border-purple-500/30 backdrop-blur-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-white flex items-center justify-center gap-2">
              <Mail className="w-6 h-6" />
              Questions About These Terms?
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-300 mb-6">
              If you have any questions about these Terms of Service or need clarification on any point, please contact our legal team.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-colors">
                Contact Legal Team
              </button>
              <button className="border border-white/20 text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/10 transition-colors">
                legal@flickmate.com
              </button>
            </div>
            <div className="mt-6 pt-6 border-t border-white/10">
              <p className="text-gray-400 text-sm">
                <strong>FlickMate, Inc.</strong><br />
                123 Entertainment Blvd, Los Angeles, CA 90210<br />
                United States
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}