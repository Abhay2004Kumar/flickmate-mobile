'use client'

import Link from 'next/link'
import { 
  Film, 
  Heart, 
  Mail, 
  HelpCircle, 
  Shield, 
  FileText,
  Twitter,
  Github,
  Instagram,
  Youtube,
  CreditCard
} from 'lucide-react'
import { DonationButton } from './payment'

const footerSections = [
  {
    title: 'Product',
    links: [
      { name: 'Discover Movies', href: '/movies' },
      { name: 'TV Shows', href: '/tv-shows' },
      { name: 'Watchlist', href: '/watchlist' },
      { name: 'Community', href: '/community' },
    ]
  },
  {
    title: 'Support',
    links: [
      { name: 'Help Center', href: '/help', icon: HelpCircle },
      { name: 'Contact Us', href: '/contact', icon: Mail },
      { name: 'Privacy Policy', href: '/privacy', icon: Shield },
      { name: 'Terms of Service', href: '/terms', icon: FileText },
    ]
  }
]

const socialLinks = [
  { name: 'Twitter', href: '#', icon: Twitter },
  { name: 'GitHub', href: '#', icon: Github },
  { name: 'Instagram', href: '#', icon: Instagram },
  { name: 'YouTube', href: '#', icon: Youtube },
]

export default function Footer() {
  return (
    <footer className="footer-flickmate">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="bg-flickmate-red p-2 rounded-lg">
                <Film className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-flickmate">FlickMate</span>
            </Link>
            <p className="text-flickmate-text-muted mb-6 max-w-sm">
              Your ultimate destination for discovering amazing movies and TV shows. 
              Join our community of film enthusiasts and never miss a great story.
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social) => {
                const Icon = social.icon
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    className="w-10 h-10 bg-flickmate-tertiary rounded-lg flex items-center justify-center text-flickmate-text-muted hover:text-flickmate hover:bg-flickmate-red transition-colors"
                    aria-label={social.name}
                  >
                    <Icon className="w-5 h-5" />
                  </a>
                )
              })}
            </div>
          </div>

          {/* Footer Links */}
          {footerSections.map((section) => (
            <div key={section.title}>
              <h3 className="text-flickmate font-semibold mb-4">{section.title}</h3>
              <ul className="space-y-3">
                {section.links.map((link) => {
                  const Icon = 'icon' in link ? link.icon : null
                  return (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="footer-link-flickmate transition-colors flex items-center gap-2 group"
                      >
                        {Icon && <Icon className="w-4 h-4 group-hover:text-flickmate-red" />}
                        {link.name}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}

          {/* Support Us Section */}
          <div>
            <h3 className="text-flickmate font-semibold mb-4">Support FlickMate</h3>
            <div className="space-y-4">
              <p className="text-flickmate-text-muted text-sm">
                Help us keep FlickMate free and amazing for everyone. Your support means the world to us!
              </p>
              <div className="space-y-3">
                <DonationButton />
              </div>
              <div className="flex items-center gap-2 text-xs text-flickmate-text-muted">
                <CreditCard className="w-4 h-4" />
                <span>Secure payments via Stripe</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-flickmate mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-6 text-flickmate-text-muted text-sm">
              <p>&copy; 2025 FlickMate. All rights reserved.</p>
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-flickmate-red" />
                <span>Made for movie lovers</span>
              </div>
            </div>
            <div className="flex items-center gap-6 text-flickmate-text-muted text-sm">
              <Link href="/privacy" className="footer-link-flickmate">
                Privacy
              </Link>
              <Link href="/terms" className="footer-link-flickmate">
                Terms
              </Link>
              <Link href="/contact" className="footer-link-flickmate">
                Contact
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}