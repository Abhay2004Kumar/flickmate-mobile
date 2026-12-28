'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Trophy, X, Star } from 'lucide-react'

interface BadgeNotification {
  id: string
  name: string
  description: string
  icon: string
  color: string
  category: string
}

interface BadgeNotificationProps {
  badges: BadgeNotification[]
  onClose: () => void
  onViewAll?: () => void
}

export function BadgeNotification({ badges, onClose, onViewAll }: BadgeNotificationProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (badges.length === 0) return

    // Auto advance to next badge every 3 seconds
    const timer = setTimeout(() => {
      if (currentIndex < badges.length - 1) {
        setCurrentIndex(currentIndex + 1)
      } else {
        // All badges shown, close after a delay
        setTimeout(() => {
          setIsVisible(false)
          setTimeout(onClose, 300)
        }, 2000)
      }
    }, 3000)

    return () => clearTimeout(timer)
  }, [currentIndex, badges.length, onClose])

  if (!isVisible || badges.length === 0) return null

  const currentBadge = badges[currentIndex]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 50 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, y: -50 }}
        className="fixed bottom-6 right-6 z-50 max-w-sm"
      >
        <Card className="bg-gradient-to-br from-yellow-900/95 to-amber-900/95 backdrop-blur-xl border-yellow-500/50 shadow-2xl">
          <CardContent className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-yellow-500/20 rounded-full">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                </div>
                <div className="text-lg font-bold text-white">
                  Badge Earned!
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsVisible(false)
                  setTimeout(onClose, 300)
                }}
                className="text-yellow-300 hover:text-white hover:bg-yellow-500/20 h-auto p-1"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Badge Display */}
            <div className="text-center mb-4">
              <div className="text-6xl mb-3 animate-bounce">
                {currentBadge.icon}
              </div>
              <div className="text-xl font-bold text-white mb-2">
                {currentBadge.name}
              </div>
              <div className="text-sm text-yellow-200 mb-3">
                {currentBadge.description}
              </div>
              <div className="inline-flex items-center px-2 py-1 bg-yellow-500/20 rounded-full text-xs text-yellow-300 font-medium">
                <Star className="w-3 h-3 mr-1" />
                {currentBadge.category}
              </div>
            </div>

            {/* Progress Indicator */}
            {badges.length > 1 && (
              <div className="flex items-center justify-center space-x-1 mb-4">
                {badges.map((_, index) => (
                  <div
                    key={index}
                    className={`h-1.5 w-6 rounded-full transition-colors duration-300 ${
                      index <= currentIndex ? 'bg-yellow-400' : 'bg-yellow-400/30'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex space-x-2">
              {onViewAll && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onViewAll()
                    setIsVisible(false)
                    setTimeout(onClose, 300)
                  }}
                  className="flex-1 bg-transparent border-yellow-500/50 text-yellow-300 hover:bg-yellow-500/20"
                >
                  View All Badges
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => {
                  if (currentIndex < badges.length - 1) {
                    setCurrentIndex(currentIndex + 1)
                  } else {
                    setIsVisible(false)
                    setTimeout(onClose, 300)
                  }
                }}
                className="bg-yellow-500 hover:bg-yellow-600 text-black font-medium"
              >
                {currentIndex < badges.length - 1 ? 'Next' : 'Awesome!'}
              </Button>
            </div>

            {/* Badge Counter */}
            {badges.length > 1 && (
              <div className="text-xs text-yellow-300/70 text-center mt-2">
                Badge {currentIndex + 1} of {badges.length}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  )
}

// Hook for managing badge notifications
export function useBadgeNotifications() {
  const [notifications, setNotifications] = useState<BadgeNotification[]>([])
  const [isShowing, setIsShowing] = useState(false)

  const showBadgeNotifications = (badges: BadgeNotification[]) => {
    if (badges.length > 0) {
      setNotifications(badges)
      setIsShowing(true)
    }
  }

  const clearNotifications = () => {
    setIsShowing(false)
    setNotifications([])
  }

  return {
    notifications,
    isShowing,
    showBadgeNotifications,
    clearNotifications
  }
}