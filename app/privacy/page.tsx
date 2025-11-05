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
    <div className="min-h-screen bg-flickmate">
      <div className="container mx-auto px-4 py-8 md:py-16">
        {/* Header */}
        <div className="text-center mb-12 md:mb-16">
          <div className="flex justify-center mb-6 md:mb-8">
            <div className="bg-flickmate-red p-4 md:p-6 rounded-2xl shadow-2xl">
              <Shield className="w-12 h-12 md:w-16 md:h-16 text-white" />
            </div>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-flickmate mb-4 md:mb-6">
            Privacy Policy
          </h1>
          <p className="text-lg md:text-xl text-flickmate-text-secondary mb-8 md:mb-12 max-w-3xl mx-auto leading-relaxed">
            Your privacy is important to us. This policy explains how we collect, use, and protect your information when you use FlickMate.
          </p>
          
          <div className="flex flex-wrap justify-center gap-3 md:gap-4 mb-8 md:mb-12">
            <Badge className="bg-green-600/20 text-green-400 border-green-600/30 px-4 py-2 text-sm md:text-base">
              <Calendar className="w-4 h-4 mr-2" />
              Last Updated: December 2024
            </Badge>
            <Badge className="bg-blue-600/20 text-blue-400 border-blue-600/30 px-4 py-2 text-sm md:text-base">
              <FileText className="w-4 h-4 mr-2" />
              GDPR Compliant
            </Badge>
            <Badge className="bg-flickmate-red/20 text-flickmate-red border-flickmate-red/30 px-4 py-2 text-sm md:text-base">
              <Shield className="w-4 h-4 mr-2" />
              CCPA Compliant
            </Badge>
          </div>
        </div>

        {/* Quick Summary */}
        <Card className="max-w-6xl mx-auto mb-12 md:mb-16 bg-flickmate-secondary border-flickmate backdrop-blur-xl shadow-2xl flat">
          <CardHeader className="pb-6">
            <CardTitle className="text-flickmate text-xl md:text-2xl flex items-center gap-3">
              <AlertCircle className="w-6 h-6 md:w-8 md:h-8 text-flickmate-red" />
              Privacy at a Glance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              <div className="text-center group">
                <div className="bg-flickmate-tertiary hover:bg-flickmate-border p-4 md:p-6 rounded-2xl w-fit mx-auto mb-4 transition-all duration-300 group-hover:scale-105">
                  <Eye className="w-8 h-8 md:w-10 md:h-10 text-blue-400" />
                </div>
                <h3 className="font-semibold text-flickmate mb-3 text-lg md:text-xl">What We Collect</h3>
                <p className="text-flickmate-text-secondary text-sm md:text-base leading-relaxed">
                  Account info, usage data, and preferences to provide personalized recommendations
                </p>
              </div>
              <div className="text-center group">
                <div className="bg-flickmate-tertiary hover:bg-flickmate-border p-4 md:p-6 rounded-2xl w-fit mx-auto mb-4 transition-all duration-300 group-hover:scale-105">
                  <Lock className="w-8 h-8 md:w-10 md:h-10 text-green-400" />
                </div>
                <h3 className="font-semibold text-flickmate mb-3 text-lg md:text-xl">How We Protect</h3>
                <p className="text-flickmate-text-secondary text-sm md:text-base leading-relaxed">
                  Industry-standard encryption, secure servers, and strict access controls
                </p>
              </div>
              <div className="text-center group sm:col-span-2 lg:col-span-1">
                <div className="bg-flickmate-tertiary hover:bg-flickmate-border p-4 md:p-6 rounded-2xl w-fit mx-auto mb-4 transition-all duration-300 group-hover:scale-105">
                  <UserCheck className="w-8 h-8 md:w-10 md:h-10 text-flickmate-red" />
                </div>
                <h3 className="font-semibold text-flickmate mb-3 text-lg md:text-xl">Your Control</h3>
                <p className="text-flickmate-text-secondary text-sm md:text-base leading-relaxed">
                  Full control over your data with privacy settings and deletion options
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Privacy Sections */}
        <div className="max-w-6xl mx-auto space-y-8 md:space-y-12">
          {privacySections.map((section, sectionIndex) => {
            const Icon = section.icon
            return (
              <Card 
                key={section.id} 
                className="bg-flickmate-secondary border-flickmate backdrop-blur-xl shadow-xl hover:shadow-2xl transition-all duration-500 group animate-fade-in flat"
                style={{ animationDelay: `${sectionIndex * 100}ms` }}
              >
                <CardHeader className="pb-6">
                  <CardTitle className="text-flickmate flex items-center gap-3 md:gap-4 group">
                    <div className="bg-flickmate-red p-3 md:p-4 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                      <Icon className="w-6 h-6 md:w-8 md:h-8 text-white" />
                    </div>
                    <span className="text-xl md:text-2xl lg:text-3xl font-bold">{section.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6 md:space-y-8">
                    {section.content.map((item, itemIndex) => (
                      <div 
                        key={itemIndex} 
                        className="border-l-4 border-flickmate-red/50 pl-6 md:pl-8 hover:border-flickmate-red transition-colors duration-300 group/item"
                        style={{ animationDelay: `${(sectionIndex * 100) + (itemIndex * 50)}ms` }}
                      >
                        <h4 className="font-semibold text-flickmate mb-3 md:mb-4 text-lg md:text-xl group-hover/item:text-flickmate-red transition-colors duration-300">
                          {item.subtitle}
                        </h4>
                        <p className="text-flickmate-text-secondary leading-relaxed text-base md:text-lg">
                          {item.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Contact Section */}
        <Card className="max-w-4xl mx-auto mt-12 md:mt-16 bg-flickmate-secondary border-flickmate backdrop-blur-xl shadow-2xl hover:shadow-flickmate-red/10 transition-all duration-500 flat">
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-flickmate text-xl md:text-2xl lg:text-3xl flex items-center justify-center gap-3 md:gap-4">
              <Shield className="w-8 h-8 md:w-10 md:h-10 text-flickmate-red" />
              Questions About Privacy?
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-flickmate-text-secondary mb-8 md:mb-10 text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
              If you have any questions about this Privacy Policy or how we handle your data, please don&apos;t hesitate to contact us.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-center max-w-2xl mx-auto">
              <button className="bg-flickmate-red hover:bg-flickmate-red-hover text-white px-6 md:px-8 py-3 md:py-4 rounded-xl font-semibold transition-all duration-300 hover:scale-105 shadow-lg text-base md:text-lg">
                Contact Privacy Team
              </button>
              <button className="border-2 border-flickmate hover:border-flickmate-red text-flickmate-text-secondary hover:text-flickmate bg-flickmate-tertiary hover:bg-flickmate-border px-6 md:px-8 py-3 md:py-4 rounded-xl font-semibold transition-all duration-300 hover:scale-105 text-base md:text-lg">
                privacy@flickmate.com
              </button>
            </div>
            <p className="text-flickmate-text-muted text-sm md:text-base mt-6 md:mt-8">
              We typically respond to privacy inquiries within 48 hours
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}