'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { 
  Search, 
  ChevronDown, 
  HelpCircle, 
  Book, 
  Users, 
  Settings, 
  Gauge,
  MessageCircle
} from 'lucide-react'

const helpCategories = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    icon: Book,
    description: 'Learn the basics of using FlickMate',
    articles: [
      {
        title: 'Creating Your Account',
        content: 'Learn how to sign up and set up your FlickMate profile to get personalized recommendations.'
      },
      {
        title: 'Finding Movies & TV Shows',
        content: 'Discover how to search, browse, and explore our vast collection of movies and TV shows.'
      },
      {
        title: 'Understanding Recommendations',
        content: 'Learn how our AI-powered recommendation system works to suggest content you\'ll love.'
      },
      {
        title: 'Setting Up Your Watchlist',
        content: 'Organize your must-watch content with our easy-to-use watchlist feature.'
      }
    ]
  },
  {
    id: 'reviews-ratings',
    title: 'Reviews & Verdicts',
    icon: Gauge,
    description: 'Write reviews and choose a verdict',
    articles: [
      {
        title: 'Writing Your First Review',
        content: 'Step-by-step guide to writing helpful and engaging reviews for movies and TV shows.'
      },
      {
        title: 'How the FlickMate Meter works',
        content: 'Choose Masterpiece, Worth Watching, Casual Watch or Skip. The meter shows the share of votes for each choice. A tie for first appears as Mixed. You can change your vote at any time.'
      },
      {
        title: 'Review Guidelines',
        content: 'Learn about our community guidelines for writing respectful and constructive reviews.'
      },
      {
        title: 'Earning Review Badges',
        content: 'Discover how to unlock achievements and badges by contributing quality reviews.'
      }
    ]
  },
  {
    id: 'community',
    title: 'Community Features',
    icon: Users,
    description: 'Connect with other movie and TV enthusiasts',
    articles: [
      {
        title: 'Joining Discussions',
        content: 'Participate in community discussions about your favorite movies and shows.'
      },
      {
        title: 'Creating Polls',
        content: 'Learn how to create engaging polls and vote on community favorites.'
      },
      {
        title: 'Following Other Users',
        content: 'Build your network by following users with similar tastes and interests.'
      },
      {
        title: 'Community Guidelines',
        content: 'Understand our community rules and how to report inappropriate content.'
      }
    ]
  },
  {
    id: 'features',
    title: 'Features & Tools',
    icon: Settings,
    description: 'Make the most of FlickMate\'s features',
    articles: [
      {
        title: 'Smart Search Tips',
        content: 'Master our search functionality with filters, genres, and advanced options.'
      },
      {
        title: 'Personalization Settings',
        content: 'Customize your experience with language, genre preferences, and notification settings.'
      },
      {
        title: 'Streaming Integration',
        content: 'Learn how to connect your streaming services to see where content is available.'
      },
      {
        title: 'Mobile App Features',
        content: 'Discover exclusive features available on our mobile applications.'
      }
    ]
  },
  {
    id: 'account',
    title: 'Account & Privacy',
    icon: HelpCircle,
    description: 'Manage your account and privacy settings',
    articles: [
      {
        title: 'Managing Your Profile',
        content: 'Update your profile information, avatar, and bio to personalize your account.'
      },
      {
        title: 'Privacy Settings',
        content: 'Reviews and their verdict badges are public. Manage profile and watchlist visibility in Settings.'
      },
      {
        title: 'Changing Your Password',
        content: 'Learn how to update your password and enable two-factor authentication.'
      },
      {
        title: 'Deleting Your Account',
        content: 'Understand the process and implications of permanently deleting your FlickMate account.'
      }
    ]
  }
]

const popularArticles = [
  'How do recommendations work?',
  'Why can\'t I find a specific movie?',
  'How to write a good review?',
  'What are badges and how do I earn them?',
  'How to report inappropriate content?',
  'Can I sync my watchlist across devices?'
]

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [openCategories, setOpenCategories] = useState<string[]>(['getting-started'])

  const toggleCategory = (categoryId: string) => {
    setOpenCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    )
  }

  const filteredCategories = helpCategories.filter(category =>
    category.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    category.articles.some(article => 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.content.toLowerCase().includes(searchQuery.toLowerCase())
    )
  )

  return (
    <div className="min-h-screen bg-flickmate">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="bg-flickmate-red p-4 rounded-full">
              <HelpCircle className="w-12 h-12 text-white" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Help Center
          </h1>
          <p className="text-xl text-flickmate-secondary mb-8 max-w-2xl mx-auto">
            Find answers to your questions and learn how to make the most of FlickMate
          </p>

          {/* Search */}
          <div className="relative max-w-md mx-auto mb-8">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-flickmate-secondary w-5 h-5" />
            <Input
              placeholder="Search help articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 input-flickmate"
            />
          </div>

          {/* Popular Articles */}
          <div className="mb-12">
            <h2 className="text-lg font-semibold text-white mb-4">Popular Questions</h2>
            <div className="flex flex-wrap justify-center gap-2">
              {popularArticles.map((article, index) => (
                <Badge key={index} variant="secondary" className="bg-flickmate-secondary/20 text-flickmate-secondary hover:bg-flickmate-red/20 hover:text-flickmate-red">
                  {article}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Help Categories */}
        <div className="max-w-4xl mx-auto">
          {filteredCategories.map((category) => {
            const Icon = category.icon
            const isOpen = openCategories.includes(category.id)
            
            return (
              <Card key={category.id} className="mb-6 card-flickmate">
                <Collapsible open={isOpen} onOpenChange={() => toggleCategory(category.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-flickmate-secondary/10 transition-colors">
                      <CardTitle className="flex items-center justify-between text-white">
                        <div className="flex items-center gap-3">
                          <div className="bg-flickmate-red p-2 rounded-lg">
                            <Icon className="w-6 h-6 text-white" />
                          </div>
                          <div className="text-left">
                            <h3 className="text-xl font-bold">{category.title}</h3>
                            <p className="text-sm text-flickmate-secondary font-normal mt-1">
                              {category.description}
                            </p>
                          </div>
                        </div>
                        <ChevronDown className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <div className="grid md:grid-cols-2 gap-4">
                        {category.articles.map((article, index) => (
                          <div key={index} className="p-4 bg-flickmate-secondary/10 rounded-lg border border-flickmate-secondary/20">
                            <h4 className="font-semibold text-white mb-2">{article.title}</h4>
                            <p className="text-flickmate-secondary text-sm">{article.content}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            )
          })}
        </div>

        {/* Contact Support */}
        <Card className="max-w-2xl mx-auto mt-12 card-flickmate">
          <CardHeader className="text-center">
            <CardTitle className="text-white flex items-center justify-center gap-2">
              <MessageCircle className="w-6 h-6" />
              Still Need Help?
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-flickmate-secondary mb-6">
              Can&apos;t find what you&apos;re looking for? Our support team is here to help!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="btn-flickmate-primary px-6 py-3 rounded-lg font-semibold">
                Contact Support
              </button>
              <button className="border border-flickmate-secondary/20 text-white px-6 py-3 rounded-lg font-semibold hover:bg-flickmate-secondary/10 transition-colors">
                Community Forum
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}