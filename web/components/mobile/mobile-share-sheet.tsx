'use client'

import { useState } from 'react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { ExternalLink, Share2 } from 'lucide-react'

interface MobileShareSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  shareTitle: string
  shareText?: string
}

// Ported from the desktop detail pages' share Popover (same navigator.share ->
// clipboard fallback, same per-platform URL construction) — no fabricated
// friends/contacts list, since this app has no such data.
export function MobileShareSheet({ open, onOpenChange, shareTitle, shareText }: MobileShareSheetProps) {
  const [copied, setCopied] = useState(false)

  const handleNativeShare = async () => {
    const shareData = {
      title: `${shareTitle} - FlickMate`,
      text: shareText || `Check out "${shareTitle}" on FlickMate!`,
      url: window.location.href,
    }

    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share(shareData)
        onOpenChange(false)
        return
      } catch (error: unknown) {
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('Share failed:', error)
        }
        return
      }
    }
    handleCopyLink()
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Copy to clipboard failed:', error)
    }
  }

  const handleSocialShare = (platform: string) => {
    const url = encodeURIComponent(window.location.href)
    const title = encodeURIComponent(`Check out "${shareTitle}" on FlickMate!`)
    let shareUrl = ''

    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${title}`
        break
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`
        break
      case 'reddit':
        shareUrl = `https://reddit.com/submit?url=${url}&title=${title}`
        break
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
        break
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${title}%20${url}`
        break
      default:
        return
    }

    window.open(shareUrl, '_blank', 'width=600,height=400')
    onOpenChange(false)
  }

  const SOCIAL_PLATFORMS = [
    { key: 'twitter', label: 'X (Twitter)', badge: 'X', color: 'bg-blue-500' },
    { key: 'facebook', label: 'Facebook', badge: 'f', color: 'bg-blue-600' },
    { key: 'reddit', label: 'Reddit', badge: 'r', color: 'bg-orange-500 rounded-full' },
    { key: 'whatsapp', label: 'WhatsApp', badge: '✳', color: 'bg-green-500 rounded-full' },
    { key: 'linkedin', label: 'LinkedIn', badge: 'in', color: 'bg-blue-700' },
  ]

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="bg-flickmate-elevated border-flickmate text-flickmate">
        <DrawerHeader>
          <DrawerTitle className="text-flickmate">Share &ldquo;{shareTitle}&rdquo;</DrawerTitle>
        </DrawerHeader>

        <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-1">
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-flickmate active:bg-flickmate-tertiary"
            >
              <Share2 className="w-5 h-5 text-flickmate-red" />
              Share via device...
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-flickmate active:bg-flickmate-tertiary"
          >
            <ExternalLink className="w-5 h-5 text-flickmate-red" />
            {copied ? 'Link copied!' : 'Copy Link'}
          </button>

          <div className="border-t border-flickmate my-2" />

          {SOCIAL_PLATFORMS.map((platform) => (
            <button
              key={platform.key}
              type="button"
              onClick={() => handleSocialShare(platform.key)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-flickmate-secondary active:bg-flickmate-tertiary"
            >
              <span className={`w-6 h-6 flex items-center justify-center text-white font-bold text-xs rounded ${platform.color}`}>
                {platform.badge}
              </span>
              Share on {platform.label}
            </button>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
