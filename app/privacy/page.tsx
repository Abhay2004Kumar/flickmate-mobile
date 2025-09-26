'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Shield, 
  Eye, 
  Lock, 
  Database, 
  Share2, 
  Cookie,
  UserCheck,
  FileText,
  Calendar,
  AlertCircle
} from 'lucide-react'

const privacySections = [
  {
    id: 'information-collection',
    title: 'Information We Collect',
    icon: Database,
    content: [
      {
        subtitle: 'Personal Information',
        text: 'When you create an account, we collect your email address, username, and any profile information you choose to provide, such as your name, bio, and profile picture.'
      },
      {
        subtitle: 'Usage Data',
        text: 'We collect information about how you interact with FlickMate, including movies and TV shows you rate, reviews you write, discussions you participate in, and your browsing patterns.'
      },
      {
        subtitle: 'Device Information',
        text: 'We may collect information about the device you use to access FlickMate, including IP address, browser type, operating system, and device identifiers.'
      },
      {
        subtitle: 'Cookies and Tracking',
        text: 'We use cookies and similar technologies to enhance your experience, remember your preferences, and analyze usage patterns. You can control cookie settings in your browser.'
      }
    ]
  },
  {
    id: 'information-use',
    title: 'How We Use Your Information',
    icon: Eye,
    content: [
      {
        subtitle: 'Service Provision',
        text: 'We use your information to provide and improve FlickMate\'s features, including personalized recommendations, user authentication, and community features.'
      },
      {
        subtitle: 'Personalization',
        text: 'Your ratings, reviews, and preferences help us recommend movies and TV shows you might enjoy and customize your FlickMate experience.'
      },
      {
        subtitle: 'Communication',
        text: 'We may send you service-related notifications, updates about new features, and marketing communications (which you can opt out of at any time).'
      },
      {
        subtitle: 'Analytics and Improvement',
        text: 'We analyze usage patterns to improve our services, fix bugs, develop new features, and ensure the security of our platform.'
      }
    ]
  },
  {
    id: 'information-sharing',
    title: 'Information Sharing',
    icon: Share2,
    content: [
      {
        subtitle: 'Public Information',
        text: 'Your profile information, reviews, ratings, and discussion posts are public by default. You can adjust privacy settings to control what information is visible to other users.'
      },
      {
        subtitle: 'Service Providers',
        text: 'We may share information with third-party service providers who help us operate FlickMate, such as hosting services, analytics providers, and customer support tools.'
      },
      {
        subtitle: 'Legal Requirements',
        text: 'We may disclose your information if required by law, to protect our rights, prevent fraud, or ensure the safety of our users.'
      },
      {
        subtitle: 'Business Transfers',
        text: 'In the event of a merger, acquisition, or sale of assets, your information may be transferred to the new entity, subject to the same privacy protections.'
      }
    ]
  },
  {
    id: 'data-security',
    title: 'Data Security',
    icon: Lock,
    content: [
      {
        subtitle: 'Security Measures',
        text: 'We implement industry-standard security measures to protect your information, including encryption, secure servers, and regular security audits.'
      },
      {
        subtitle: 'Password Protection',
        text: 'Passwords are encrypted and stored securely. We recommend using strong, unique passwords and enabling two-factor authentication when available.'
      },
      {
        subtitle: 'Data Breach Response',
        text: 'In the unlikely event of a data breach, we will notify affected users and relevant authorities in accordance with applicable laws and regulations.'
      },
      {
        subtitle: 'Access Controls',
        text: 'Access to your personal information is restricted to authorized personnel who need it to provide services or support.'
      }
    ]
  },
  {
    id: 'your-rights',
    title: 'Your Rights and Choices',
    icon: UserCheck,
    content: [
      {
        subtitle: 'Account Management',
        text: 'You can update, correct, or delete your account information at any time through your profile settings.'
      },
      {
        subtitle: 'Privacy Settings',
        text: 'Control who can see your profile, reviews, and activity through your privacy settings. You can make your profile private or limit visibility to followers only.'
      },
      {
        subtitle: 'Data Portability',
        text: 'You have the right to request a copy of your data in a portable format. Contact us to request your data export.'
      },
      {
        subtitle: 'Account Deletion',
        text: 'You can delete your account at any time. This will remove your personal information, though some anonymized data may be retained for analytics purposes.'
      },
      {
        subtitle: 'Marketing Communications',
        text: 'You can opt out of marketing emails and notifications at any time through your account settings or by clicking unsubscribe in our emails.'
      }
    ]
  },
  {
    id: 'cookies',
    title: 'Cookies and Tracking Technologies',
    icon: Cookie,
    content: [
      {
        subtitle: 'Essential Cookies',
        text: 'These are necessary for the basic functioning of FlickMate, including user authentication and security features.'
      },
      {
        subtitle: 'Analytics Cookies',
        text: 'We use analytics cookies to understand how users interact with our service and improve the user experience.'
      },
      {
        subtitle: 'Preference Cookies',
        text: 'These remember your settings and preferences, such as language selection and theme preferences.'
      },
      {
        subtitle: 'Marketing Cookies',
        text: 'With your consent, we may use cookies to personalize advertising and marketing communications.'
      }
    ]
  }
]

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 rounded-full">
              <Shield className="w-12 h-12 text-white" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Privacy Policy
          </h1>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            Your privacy is important to us. This policy explains how we collect, use, and protect your information when you use FlickMate.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
              <Calendar className="w-4 h-4 mr-2" />
              Last Updated: December 2024
            </Badge>
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
              <FileText className="w-4 h-4 mr-2" />
              GDPR Compliant
            </Badge>
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              <Shield className="w-4 h-4 mr-2" />
              CCPA Compliant
            </Badge>
          </div>
        </div>

        {/* Quick Summary */}
        <Card className="max-w-4xl mx-auto mb-12 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-blue-500/30 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <AlertCircle className="w-6 h-6" />
              Privacy at a Glance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="bg-white/10 p-3 rounded-lg w-fit mx-auto mb-3">
                  <Eye className="w-6 h-6 text-blue-400" />
                </div>
                <h3 className="font-semibold text-white mb-2">What We Collect</h3>
                <p className="text-gray-300 text-sm">
                  Account info, usage data, and preferences to provide personalized recommendations
                </p>
              </div>
              <div className="text-center">
                <div className="bg-white/10 p-3 rounded-lg w-fit mx-auto mb-3">
                  <Lock className="w-6 h-6 text-green-400" />
                </div>
                <h3 className="font-semibold text-white mb-2">How We Protect</h3>
                <p className="text-gray-300 text-sm">
                  Industry-standard encryption, secure servers, and strict access controls
                </p>
              </div>
              <div className="text-center">
                <div className="bg-white/10 p-3 rounded-lg w-fit mx-auto mb-3">
                  <UserCheck className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="font-semibold text-white mb-2">Your Control</h3>
                <p className="text-gray-300 text-sm">
                  Full control over your data with privacy settings and deletion options
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Privacy Sections */}
        <div className="max-w-4xl mx-auto space-y-8">
          {privacySections.map((section) => {
            const Icon = section.icon
            return (
              <Card key={section.id} className="bg-white/5 border-white/10 backdrop-blur-xl">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-3">
                    <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-2 rounded-lg">
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xl">{section.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {section.content.map((item, itemIndex) => (
                      <div key={itemIndex} className="border-l-4 border-purple-500/50 pl-6">
                        <h4 className="font-semibold text-white mb-2">{item.subtitle}</h4>
                        <p className="text-gray-300 leading-relaxed">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Contact Section */}
        <Card className="max-w-2xl mx-auto mt-12 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border-purple-500/30 backdrop-blur-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-white flex items-center justify-center gap-2">
              <Shield className="w-6 h-6" />
              Questions About Privacy?
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-300 mb-6">
              If you have any questions about this Privacy Policy or how we handle your data, please don&apos;t hesitate to contact us.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-colors">
                Contact Privacy Team
              </button>
              <button className="border border-white/20 text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/10 transition-colors">
                privacy@flickmate.com
              </button>
            </div>
            <p className="text-gray-400 text-sm mt-4">
              We typically respond to privacy inquiries within 48 hours
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}