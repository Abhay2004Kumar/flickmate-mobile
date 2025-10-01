'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Trophy, Star, Target, Award} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface BadgeEarned {
  id: string
  name: string
  description: string
  icon: string
  color: string
  category: string
  earnedAt: string
}

interface BadgeProgress {
  badge: {
    id: string
    name: string
    description: string
    icon: string
    color: string
    category: string
  }
  progress: number
  total: number
  percentage: number
  progressText: string
}

interface UserProgress {
  points: {
    totalPoints: number
    level: number
    breakdown: {
      quizzes: number
      reviews: number
      ratings: number
      discussions: number
      polls: number
      other: number
    }
    statistics: {
      totalQuizzes: number
      perfectQuizzes: number
      totalReviews: number
      totalRatings: number
      totalDiscussions: number
      totalPolls: number
    }
  }
  badges: {
    earned: BadgeEarned[]
    progress: BadgeProgress[]
  }
}

interface BadgeProgressWidgetProps {
  className?: string
}

export function BadgeProgressWidget({ className = '' }: BadgeProgressWidgetProps) {
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null)
  const [loading, setLoading] = useState(true)
  const [showProgress, setShowProgress] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    fetchUserProgress()
  }, [])

  const fetchUserProgress = async () => {
    try {
      const response = await fetch('/api/user/progress')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setUserProgress(data.data)
        }
      }
    } catch (error) {
      console.error('Error fetching user progress:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading || !userProgress) {
    return (
      <Card className={`bg-gradient-to-br from-slate-900/50 to-slate-800/50 backdrop-blur-xl border-slate-700 ${className}`}>
        <CardContent className="p-4">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-300/20 rounded w-3/4 mb-2"></div>
            <div className="h-2 bg-gray-300/20 rounded w-full"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const nextBadge = userProgress.badges.progress[0]

  return (
    <div className={className}>
      {/* Points Summary */}
      <Card className="bg-gradient-to-br from-yellow-900/30 to-amber-900/30 backdrop-blur-xl border-yellow-500/20 mb-4">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Star className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <div className="text-lg font-bold text-white">
                  {userProgress.points.totalPoints.toLocaleString()} Points
                </div>
                <div className="text-sm text-gray-300">
                  Level {userProgress.points.level} • {userProgress.badges.earned.length} Badges
                </div>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowProgress(!showProgress)}
                className="bg-transparent border-yellow-500/50 text-yellow-300 hover:bg-yellow-500/10"
              >
                <Trophy className="w-4 h-4 mr-2" />
                {showProgress ? 'Hide' : 'Show'} Progress
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  setRefreshing(true)
                  try {
                    const response = await fetch('/api/badges/check', {
                      method: 'POST'
                    })
                    if (response.ok) {
                      // Refresh the data
                      await fetchUserProgress()
                      // Show a success message
                      console.log('Badges checked and refreshed')
                    }
                  } catch (error) {
                    console.error('Error checking badges:', error)
                  } finally {
                    setRefreshing(false)
                  }
                }}
                disabled={refreshing}
                className="bg-transparent border-green-500/50 text-green-300 hover:bg-green-500/10"
              >
                {refreshing ? 'Checking...' : 'Refresh Badges'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Next Badge Progress */}
      {nextBadge && (
        <Card className="bg-gradient-to-br from-purple-900/30 to-pink-900/30 backdrop-blur-xl border-purple-500/20 mb-4">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3 mb-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Target className="w-5 h-5 text-purple-400" />
              </div>
              <div className="flex-1">
                <div className="font-semibold text-white">Next Badge: {nextBadge.badge.name}</div>
                <div className="text-sm text-gray-300">{nextBadge.badge.description}</div>
              </div>
              <div className="text-2xl">{nextBadge.badge.icon}</div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">{nextBadge.progressText}</span>
                <span className="text-purple-300 font-medium">{nextBadge.percentage}%</span>
              </div>
              <Progress value={nextBadge.percentage} className="h-2" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Progress */}
      <AnimatePresence>
        {showProgress && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4"
          >
            {/* Recent Badges */}
            {userProgress.badges.earned.length > 0 && (
              <Card className="bg-gradient-to-br from-green-900/30 to-emerald-900/30 backdrop-blur-xl border-green-500/20">
                <CardContent className="p-4">
                  <h4 className="font-semibold text-white mb-3 flex items-center">
                    <Award className="w-4 h-4 mr-2 text-green-400" />
                    Recent Badges ({userProgress.badges.earned.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {userProgress.badges.earned.slice(0, 6).map((badge) => (
                      <div
                        key={badge.id}
                        className="flex items-center space-x-2 p-2 bg-white/5 rounded-lg"
                      >
                        <span className="text-lg">{badge.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {badge.name}
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            {badge.category}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Badge Progress */}
            <Card className="bg-gradient-to-br from-slate-900/50 to-slate-800/50 backdrop-blur-xl border-slate-700">
              <CardContent className="p-4">
                <h4 className="font-semibold text-white mb-3">Badge Progress</h4>
                <div className="space-y-3">
                  {userProgress.badges.progress.slice(0, 5).map((progress) => (
                    <div key={progress.badge.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{progress.badge.icon}</span>
                          <div>
                            <div className="text-sm font-medium text-white">
                              {progress.badge.name}
                            </div>
                            <div className="text-xs text-gray-400">
                              {progress.progressText}
                            </div>
                          </div>
                        </div>
                        <div className="text-sm text-gray-300">
                          {progress.percentage}%
                        </div>
                      </div>
                      <Progress value={progress.percentage} className="h-1.5" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Points Breakdown */}
            <Card className="bg-gradient-to-br from-blue-900/30 to-indigo-900/30 backdrop-blur-xl border-blue-500/20">
              <CardContent className="p-4">
                <h4 className="font-semibold text-white mb-3">Points Breakdown</h4>
                <div className="space-y-2">
                  {Object.entries(userProgress.points.breakdown).map(([source, points]) => (
                    <div key={source} className="flex justify-between text-sm">
                      <span className="text-gray-300 capitalize">{source}</span>
                      <span className="text-white font-medium">{points.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}