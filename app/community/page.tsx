'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { 
  MessageSquare, 
  BarChart3, 
  Trophy, 
  Award, 
  Users, 
  Search,
  MessageCircle,
  Clock,
  Crown,
  Medal,
  Target,
  CheckCircle,
  ArrowLeft,
  MoreVertical,
  Edit,
  Trash2,
  Heart,
  Brain
} from 'lucide-react'
import { CreateDiscussionForm } from '@/components/create-discussion-form'
import { CreatePollForm } from '@/components/create-poll-form'
import { CreateQuizForm } from '@/components/create-quiz-form'
import { PollCard } from '@/components/poll-card'
import { QuizCard } from '@/components/quiz-card'
import { BadgeProgressWidget } from '@/components/badge-progress-widget'
import { EditDiscussionModal } from '@/components/edit-discussion-modal'
import { toast } from 'sonner'

interface Discussion {
  id: string
  title: string
  content: string
  userId: string
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  createdAt: string
  updatedAt?: string
  isPinned?: boolean
  isLocked?: boolean
  _count?: {
    replies: number
    likes: number
  }
}

interface Poll {
  id: string
  question: string
  description?: string
  userId: string
  movieId?: string
  tvShowId?: string
  endsAt?: string
  createdAt: string
  multipleChoice?: boolean
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  options: string[]
  votes?: Array<{
    optionIndex: number
    userId: string
  }>
}

interface Quiz {
  id: string
  title: string
  description?: string
  userId: string
  createdAt: string
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  _count?: {
    attempts: number
  }
}

interface LeaderboardUser {
  id: string
  name?: string
  username?: string
  image?: string
  points: number
  level: number
  badges: Array<{
    badge: {
      name: string
      icon: string
      color: string
    }
  }>
  _count?: {
    reviews: number
  }
}

interface UserBadge {
  badge: {
    id: string
    name: string
    description: string
    icon: string
    color: string
    category: string
  }
  earnedAt: string
}

interface CommunityStats {
  discussions: number
  activePolls: number
  totalPolls: number
  quizzes: number
  members: number
  badgesEarned: number
}

export default function CommunityPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('discussions')
  const [discussions, setDiscussions] = useState<Discussion[]>([])
  const [polls, setPolls] = useState<Poll[]>([])
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([])
  const [userBadges, setUserBadges] = useState<UserBadge[]>([])
  const [communityStats, setCommunityStats] = useState<CommunityStats>({
    discussions: 0,
    activePolls: 0,
    totalPolls: 0,
    quizzes: 0,
    members: 0,
    badgesEarned: 0
  })
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  // Track which data has been loaded to avoid unnecessary re-fetching
  const [loadedTabs, setLoadedTabs] = useState<Set<string>>(new Set())

  // Fetch community stats
  useEffect(() => {
    const fetchCommunityStats = async () => {
      try {
        setStatsLoading(true)
        const response = await fetch('/api/community/stats')
        const data = await response.json()
        
        if (data.success) {
          setCommunityStats(data.data)
        }
      } catch (error) {
        console.error('Failed to fetch community stats:', error)
      } finally {
        setStatsLoading(false)
      }
    }

    fetchCommunityStats()

    // Listen for badge events
    const handleBadgeEarned = () => {
      refreshStats()
    }

    window.addEventListener('badgeEarned', handleBadgeEarned)
    
    return () => {
      window.removeEventListener('badgeEarned', handleBadgeEarned)
    }
  }, [])

  const refreshStats = async () => {
    try {
      const response = await fetch('/api/community/stats')
      const data = await response.json()
      
      if (data.success) {
        setCommunityStats(data.data)
      }
    } catch (error) {
      console.error('Failed to refresh community stats:', error)
    }
  }

  const addNewDiscussion = useCallback((discussion: Discussion) => {
    // Add the new discussion to the top of the list
    setDiscussions(prev => [discussion, ...prev])
    
    // Update stats incrementally
    setCommunityStats(prev => ({
      ...prev,
      discussions: prev.discussions + 1
    }))
  }, [])

  const addNewPoll = useCallback((poll: Poll) => {
    // Add the new poll to the top of the list
    setPolls(prev => [poll, ...prev])
    
    // Update stats incrementally
    setCommunityStats(prev => ({
      ...prev,
      activePolls: prev.activePolls + 1,
      totalPolls: prev.totalPolls + 1
    }))
  }, [])

  const addNewQuiz = useCallback((quiz: Quiz) => {
    // Add the new quiz to the top of the list
    setQuizzes(prev => [quiz, ...prev])
    
    // Update stats incrementally
    setCommunityStats(prev => ({
      ...prev,
      quizzes: prev.quizzes + 1
    }))
  }, [])

  const updatePollVotes = useCallback((pollId: string, updatedPoll: Poll) => {
    // Update specific poll with new vote data
    setPolls(prev => prev.map(poll => 
      poll.id === pollId ? updatedPoll : poll
    ))
  }, [])

  const handleDeleteDiscussion = useCallback(async (discussionId: string) => {
    try {
      const response = await fetch(`/api/discussions/${discussionId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        // Remove discussion from local state
        setDiscussions(prev => prev.filter(d => d.id !== discussionId))
        
        // Update stats
        setCommunityStats(prev => ({
          ...prev,
          discussions: Math.max(0, prev.discussions - 1)
        }))
        
        toast.success('Discussion deleted successfully')
      } else {
        toast.error(data.error || 'Failed to delete discussion')
      }
    } catch (error) {
      console.error('Error deleting discussion:', error)
      toast.error('Failed to delete discussion')
    }
  }, [])

  const handleDeletePoll = useCallback(async (pollId: string) => {
    try {
      const response = await fetch(`/api/polls/${pollId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        // Remove poll from local state
        setPolls(prev => prev.filter(p => p.id !== pollId))
        
        // Update stats
        setCommunityStats(prev => ({
          ...prev,
          activePolls: Math.max(0, prev.activePolls - 1),
          totalPolls: Math.max(0, prev.totalPolls - 1)
        }))
        
        toast.success('Poll deleted successfully')
      } else {
        toast.error(data.error || 'Failed to delete poll')
      }
    } catch (error) {
      console.error('Error deleting poll:', error)
      toast.error('Failed to delete poll')
    }
  }, [])

  const handleUpdateDiscussion = useCallback((updatedDiscussion: Discussion) => {
    // Update the discussion in local state
    setDiscussions(prev => prev.map(d => 
      d.id === updatedDiscussion.id ? updatedDiscussion : d
    ))
  }, [])

  const handleTabChange = useCallback((newTab: string) => {
    setActiveTab(newTab)
    // Only show loading if we haven't loaded this tab's data yet
    if (!loadedTabs.has(newTab)) {
      setLoading(true)
    }
  }, [loadedTabs])

  // Fetch community data
  useEffect(() => {
    const fetchCommunityData = async () => {
      // Skip if data is already loaded for this tab
      if (loadedTabs.has(activeTab) && 
          (activeTab !== 'badges' || session?.user?.id)) {
        return
      }

      try {
        setLoading(true)
        
        // Fetch discussions
        if (activeTab === 'discussions' && !loadedTabs.has('discussions')) {
          const discussionsRes = await fetch('/api/discussions')
          const discussionsData = await discussionsRes.json()
          if (discussionsData.success) {
            setDiscussions(discussionsData.data)
            setLoadedTabs(prev => new Set(prev).add('discussions'))
          }
        }
        
        // Fetch polls
        if (activeTab === 'polls' && !loadedTabs.has('polls')) {
          const pollsRes = await fetch('/api/polls')
          const pollsData = await pollsRes.json()
          if (pollsData.success) {
            setPolls(pollsData.data)
            setLoadedTabs(prev => new Set(prev).add('polls'))
          }
          
          // Also fetch quizzes in the polls tab
          const quizzesRes = await fetch('/api/quiz')
          const quizzesData = await quizzesRes.json()
          if (quizzesData.quizzes) {
            setQuizzes(quizzesData.quizzes)
          }
        }
        
        // Fetch leaderboard
        if (activeTab === 'leaderboard' && !loadedTabs.has('leaderboard')) {
          const leaderboardRes = await fetch('/api/leaderboard')
          const leaderboardData = await leaderboardRes.json()
          if (leaderboardData.success) {
            setLeaderboard(leaderboardData.data)
            setLoadedTabs(prev => new Set(prev).add('leaderboard'))
          }
        }
        
        // Fetch user badges (always refresh if user changes)
        if (activeTab === 'badges' && session?.user?.id) {
          // First, check for new badges before fetching
          try {
            await fetch('/api/badges/check', { method: 'POST' })
          } catch (badgeCheckError) {
            console.log('Badge check failed (user may not be logged in):', badgeCheckError)
          }
          
          const badgesRes = await fetch('/api/badges/user')
          const badgesData = await badgesRes.json()
          if (badgesData.success) {
            setUserBadges(badgesData.data)
            setLoadedTabs(prev => new Set(prev).add('badges'))
          }
        }
      } catch (error) {
        console.error('Failed to fetch community data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchCommunityData()
  }, [activeTab, session?.user?.id, loadedTabs])

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M'
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k'
    }
    return num.toLocaleString()
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-400"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 mobile-scroll">
      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-black/20 border-b border-white/10">
        <div className="container-mobile mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => router.back()} 
                className="text-gray-300 hover:text-white p-2 sm:px-3"
              >
                <ArrowLeft className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Back</span>
              </Button>
              <h1 className="text-lg sm:text-xl font-bold text-white flex items-center">
                <Users className="w-5 h-5 sm:w-6 sm:h-6 mr-1 sm:mr-2 text-purple-400" />
                <span className="hidden xs:inline">Community</span>
              </h1>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* Mobile Search Toggle */}
              <Button
                variant="ghost"
                size="sm"
                className="sm:hidden text-gray-300 hover:text-white p-2"
                onClick={() => {
                  const searchInput = document.getElementById('mobile-search-input')
                  const searchContainer = document.getElementById('mobile-search-container')
                  if (searchContainer?.classList.contains('hidden')) {
                    searchContainer.classList.remove('hidden')
                    searchInput?.focus()
                  } else {
                    searchContainer?.classList.add('hidden')
                  }
                }}
              >
                <Search className="w-4 h-4" />
              </Button>
              
              {/* Desktop Search */}
              <div className="relative hidden sm:block">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="search"
                  placeholder="Search community..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-48 lg:w-64 bg-black/20 border-white/10 text-white placeholder-gray-400 focus:border-purple-400"
                />
              </div>
            </div>
          </div>
          
          {/* Mobile Search Bar */}
          <div id="mobile-search-container" className="hidden sm:hidden mt-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                id="mobile-search-input"
                type="search"
                placeholder="Search community..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full bg-black/20 border-white/10 text-white placeholder-gray-400 focus:border-purple-400"
              />
            </div>
          </div>
        </div>
      </nav>

      <div className="container-mobile mx-auto px-4 py-4 sm:py-6">
        {/* Community Stats */}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <Card className="bg-gradient-to-br from-purple-900/50 via-purple-800/30 to-purple-900/50 backdrop-blur-xl border-purple-500/20">
            <CardContent className="p-3 sm:p-4 text-center">
              <MessageSquare className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-1 sm:mb-2 text-purple-400" />
              <div className="text-lg sm:text-2xl font-bold text-white">
                {statsLoading ? (
                  <div className="animate-pulse bg-gray-300/20 h-6 sm:h-8 w-12 sm:w-16 mx-auto rounded"></div>
                ) : (
                  formatNumber(communityStats.discussions)
                )}
              </div>
              <div className="text-xs sm:text-sm text-gray-300">Discussions</div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-blue-900/50 via-blue-800/30 to-blue-900/50 backdrop-blur-xl border-blue-500/20">
            <CardContent className="p-3 sm:p-4 text-center">
              <BarChart3 className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-1 sm:mb-2 text-blue-400" />
              <div className="text-lg sm:text-2xl font-bold text-white">
                {statsLoading ? (
                  <div className="animate-pulse bg-gray-300/20 h-6 sm:h-8 w-12 sm:w-16 mx-auto rounded"></div>
                ) : (
                  formatNumber(communityStats.activePolls)
                )}
              </div>
              <div className="text-xs sm:text-sm text-gray-300">Active Polls</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-pink-900/50 via-purple-800/30 to-pink-900/50 backdrop-blur-xl border-pink-500/20">
            <CardContent className="p-3 sm:p-4 text-center">
              <Brain className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-1 sm:mb-2 text-pink-400" />
              <div className="text-lg sm:text-2xl font-bold text-white">
                {statsLoading ? (
                  <div className="animate-pulse bg-gray-300/20 h-6 sm:h-8 w-12 sm:w-16 mx-auto rounded"></div>
                ) : (
                  formatNumber(communityStats.quizzes)
                )}
              </div>
              <div className="text-xs sm:text-sm text-gray-300">AI Quizzes</div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-yellow-900/50 via-yellow-800/30 to-yellow-900/50 backdrop-blur-xl border-yellow-500/20">
            <CardContent className="p-3 sm:p-4 text-center">
              <Trophy className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-1 sm:mb-2 text-yellow-400" />
              <div className="text-lg sm:text-2xl font-bold text-white">
                {statsLoading ? (
                  <div className="animate-pulse bg-gray-300/20 h-6 sm:h-8 w-12 sm:w-16 mx-auto rounded"></div>
                ) : (
                  formatNumber(communityStats.members)
                )}
              </div>
              <div className="text-xs sm:text-sm text-gray-300">Members</div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-green-900/50 via-green-800/30 to-green-900/50 backdrop-blur-xl border-green-500/20">
            <CardContent className="p-3 sm:p-4 text-center">
              <Award className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-1 sm:mb-2 text-green-400" />
              <div className="text-lg sm:text-2xl font-bold text-white">
                {statsLoading ? (
                  <div className="animate-pulse bg-gray-300/20 h-6 sm:h-8 w-12 sm:w-16 mx-auto rounded"></div>
                ) : (
                  formatNumber(communityStats.badgesEarned)
                )}
              </div>
              <div className="text-xs sm:text-sm text-gray-300">Badges Earned</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4 sm:mb-6 bg-black/20 backdrop-blur-xl border border-white/10 h-auto p-1">
            <TabsTrigger 
              value="discussions" 
              className="flex flex-col xs:flex-row items-center xs:space-x-2 space-y-1 xs:space-y-0 data-[state=active]:bg-purple-600/50 data-[state=active]:text-white py-2 xs:py-3 px-1 xs:px-3 text-xs xs:text-sm min-h-[44px]"
            >
              <MessageSquare className="w-4 h-4 xs:w-5 xs:h-5" />
              <span className="text-[10px] xs:text-xs sm:text-sm">Discussions</span>
            </TabsTrigger>
            <TabsTrigger 
              value="polls" 
              className="flex flex-col xs:flex-row items-center xs:space-x-2 space-y-1 xs:space-y-0 data-[state=active]:bg-blue-600/50 data-[state=active]:text-white py-2 xs:py-3 px-1 xs:px-3 text-xs xs:text-sm min-h-[44px]"
            >
              <BarChart3 className="w-4 h-4 xs:w-5 xs:h-5" />
              <span className="text-[10px] xs:text-xs sm:text-sm">Polls & Quiz</span>
            </TabsTrigger>
            <TabsTrigger 
              value="leaderboard" 
              className="flex flex-col xs:flex-row items-center xs:space-x-2 space-y-1 xs:space-y-0 data-[state=active]:bg-yellow-600/50 data-[state=active]:text-white py-2 xs:py-3 px-1 xs:px-3 text-xs xs:text-sm min-h-[44px]"
            >
              <Trophy className="w-4 h-4 xs:w-5 xs:h-5" />
              <span className="text-[10px] xs:text-xs sm:text-sm">Leaderboard</span>
            </TabsTrigger>
            <TabsTrigger 
              value="badges" 
              className="flex flex-col xs:flex-row items-center xs:space-x-2 space-y-1 xs:space-y-0 data-[state=active]:bg-green-600/50 data-[state=active]:text-white py-2 xs:py-3 px-1 xs:px-3 text-xs xs:text-sm min-h-[44px]"
            >
              <Award className="w-4 h-4 xs:w-5 xs:h-5" />
              <span className="text-[10px] xs:text-xs sm:text-sm">Badges</span>
            </TabsTrigger>
          </TabsList>

          {/* Discussions Tab */}
          <TabsContent value="discussions" className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Community Discussions</h2>
              <CreateDiscussionForm onDiscussionCreated={(newDiscussion) => {
                // Optimistically add the new discussion
                if (newDiscussion) {
                  addNewDiscussion(newDiscussion)
                }
              }} />
            </div>

            {loading ? (
              <div className="space-y-3 sm:space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-gradient-to-br from-slate-900/50 via-purple-900/20 to-slate-900/50 backdrop-blur-xl border-purple-500/20">
                    <CardContent className="p-4 sm:p-6">
                      <div className="animate-pulse">
                        <div className="h-4 bg-gray-300/20 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-300/20 rounded w-1/2 mb-3"></div>
                        <div className="h-3 bg-gray-300/20 rounded w-1/4"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : discussions.length === 0 ? (
              <Card className="bg-gradient-to-br from-slate-900/50 via-purple-900/20 to-slate-900/50 backdrop-blur-xl border-purple-500/20">
                <CardContent className="p-6 sm:p-8 text-center">
                  <MessageSquare className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 text-purple-400" />
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No Discussions Yet</h3>
                  <p className="text-sm sm:text-base text-gray-300 mb-4">
                    Be the first to start a conversation in the community!
                  </p>
                  <CreateDiscussionForm onDiscussionCreated={(newDiscussion) => {
                    if (newDiscussion) {
                      addNewDiscussion(newDiscussion)
                    }
                  }} />
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3 sm:space-y-4">
                {discussions.map((discussion) => (
                  <Card key={discussion.id} className="bg-gradient-to-br from-slate-900/50 via-purple-900/20 to-slate-900/50 backdrop-blur-xl border-purple-500/20 hover:border-purple-400/40 transition-all duration-200">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              {discussion.isPinned && (
                                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                                  Pinned
                                </Badge>
                              )}
                              {discussion.isLocked && (
                                <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                                  Locked
                                </Badge>
                              )}
                            </div>
                            {session?.user?.id === discussion.userId && (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-gray-400 hover:text-white">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50">
                                  <EditDiscussionModal
                                    discussion={discussion}
                                    onDiscussionUpdated={handleUpdateDiscussion}
                                    trigger={
                                      <DropdownMenuItem 
                                        onSelect={(e) => e.preventDefault()}
                                        className="text-gray-300 hover:text-white hover:bg-slate-800/50 cursor-pointer"
                                      >
                                        <Edit className="mr-2 h-4 w-4" />
                                        Edit Discussion
                                      </DropdownMenuItem>
                                    }
                                  />
                                  <DropdownMenuSeparator className="bg-slate-700/50" />
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <DropdownMenuItem 
                                        onSelect={(e) => e.preventDefault()}
                                        className="text-red-300 hover:text-red-200 hover:bg-red-900/20 cursor-pointer"
                                      >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete Discussion
                                      </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50">
                                      <AlertDialogHeader>
                                        <AlertDialogTitle className="text-white">Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription className="text-gray-300">
                                          This action cannot be undone. This will permanently delete your discussion
                                          and all associated replies.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel className="bg-slate-800 border-slate-600 text-gray-300 hover:bg-slate-700">
                                          Cancel
                                        </AlertDialogCancel>
                                        <AlertDialogAction 
                                          onClick={() => handleDeleteDiscussion(discussion.id)}
                                          className="bg-red-600 hover:bg-red-700 text-white"
                                        >
                                          Delete
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                          
                          {/* Clickable Discussion Content */}
                          <div 
                            className="cursor-pointer" 
                            onClick={() => router.push(`/discussions/${discussion.id}`)}
                          >
                            <h3 className="text-base sm:text-lg font-semibold text-white mb-2 line-clamp-2 hover:text-purple-300 transition-colors">
                              {discussion.title}
                            </h3>
                            <p className="text-gray-300 text-sm mb-3 sm:mb-4 line-clamp-2 sm:line-clamp-3">
                              {discussion.content}
                            </p>
                          </div>
                          
                          <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 xs:gap-0">
                            <div className="flex flex-col xs:flex-row xs:items-center xs:space-x-4 space-y-1 xs:space-y-0">
                              <div className="flex items-center space-x-2">
                                <Avatar className="w-5 h-5 sm:w-6 sm:h-6">
                                  <AvatarImage src={discussion.user.image || ''} />
                                  <AvatarFallback className="text-xs">
                                    {(discussion.user.name || discussion.user.username || 'U')[0].toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-xs sm:text-sm text-gray-300">
                                  {discussion.user.username || discussion.user.name}
                                </span>
                              </div>
                              <div className="flex items-center space-x-1 text-gray-400 text-xs sm:text-sm">
                                <Clock className="w-3 h-3" />
                                <span>{formatTimeAgo(discussion.createdAt)}</span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-1 xs:space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-gray-400 hover:text-pink-400 transition-colors min-h-[36px] px-2 xs:px-3"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  // TODO: Implement like functionality
                                }}
                              >
                                <Heart className="w-3 h-3 xs:w-4 xs:h-4 mr-1" />
                                <span className="text-xs">{discussion._count?.likes || 0}</span>
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-gray-400 hover:text-white transition-colors min-h-[36px] px-2 xs:px-3"
                                onClick={() => router.push(`/discussions/${discussion.id}`)}
                              >
                                <MessageCircle className="w-3 h-3 xs:w-4 xs:h-4 mr-1" />
                                <span className="text-xs">{discussion._count?.replies || 0}</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Polls & Quizzes Tab */}
          <TabsContent value="polls" className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Polls & Quizzes</h2>
              <div className="flex flex-col xs:flex-row items-stretch xs:items-center space-y-2 xs:space-y-0 xs:space-x-3">
                <CreatePollForm onPollCreated={(newPoll) => {
                  // Optimistically add the new poll
                  if (newPoll) {
                    addNewPoll(newPoll)
                  }
                }} />
                <CreateQuizForm onQuizCreated={(newQuiz) => {
                  // Optimistically add the new quiz
                  if (newQuiz && session?.user) {
                    const fullQuiz: Quiz = {
                      ...newQuiz,
                      userId: session.user.id,
                      createdAt: new Date().toISOString(),
                      user: {
                        id: session.user.id,
                        name: session.user.name || undefined,
                        username: session.user.username || undefined,
                        image: session.user.image || undefined
                      },
                      _count: {
                        attempts: 0
                      }
                    }
                    addNewQuiz(fullQuiz)
                  }
                }} />
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 sm:space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-gradient-to-br from-slate-900/50 via-blue-900/20 to-slate-900/50 backdrop-blur-xl border-blue-500/20">
                    <CardContent className="p-4 sm:p-6">
                      <div className="animate-pulse">
                        <div className="h-4 bg-gray-300/20 rounded w-3/4 mb-4"></div>
                        <div className="space-y-2">
                          <div className="h-3 bg-gray-300/20 rounded w-full"></div>
                          <div className="h-3 bg-gray-300/20 rounded w-full"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : polls.length === 0 && quizzes.length === 0 ? (
              <Card className="bg-gradient-to-br from-slate-900/50 via-blue-900/20 to-slate-900/50 backdrop-blur-xl border-blue-500/20">
                <CardContent className="p-6 sm:p-8 text-center">
                  <BarChart3 className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 text-blue-400" />
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No Polls or Quizzes Yet</h3>
                  <p className="text-sm sm:text-base text-gray-300 mb-4">
                    Create the first poll or AI quiz and engage the community!
                  </p>
                  <div className="flex flex-col xs:flex-row justify-center gap-2 xs:gap-3">
                    <CreatePollForm onPollCreated={(newPoll) => {
                      if (newPoll) {
                        addNewPoll(newPoll)
                      }
                    }} />
                    <CreateQuizForm onQuizCreated={(newQuiz) => {
                      if (newQuiz && session?.user) {
                        const fullQuiz: Quiz = {
                          ...newQuiz,
                          userId: session.user.id,
                          createdAt: new Date().toISOString(),
                          user: {
                            id: session.user.id,
                            name: session.user.name || undefined,
                            username: session.user.username || undefined,
                            image: session.user.image || undefined
                          },
                          _count: {
                            attempts: 0
                          }
                        }
                        addNewQuiz(fullQuiz)
                      }
                    }} />
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4 sm:space-y-6">
                {/* Quizzes Section */}
                {quizzes.length > 0 && (
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-white mb-3 sm:mb-4 flex items-center">
                      <Brain className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-purple-400" />
                      AI Quizzes
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      {quizzes.map((quiz) => (
                        <QuizCard key={quiz.id} quiz={quiz} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Polls Section */}
                {polls.length > 0 && (
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-white mb-3 sm:mb-4 flex items-center">
                      <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-blue-400" />
                      Community Polls
                    </h3>
                    <div className="space-y-3 sm:space-y-4">
                      {polls.map((poll) => (
                        <PollCard 
                          key={poll.id} 
                          poll={poll} 
                          onVote={(updatedPoll) => {
                            // Update only the specific poll that was voted on
                            if (updatedPoll) {
                              updatePollVotes(poll.id, updatedPoll)
                            }
                          }}
                          onDelete={handleDeletePoll}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Leaderboard Tab */}
          <TabsContent value="leaderboard" className="space-y-3 sm:space-y-4">
            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 xs:gap-0">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Community Leaderboard</h2>
              <div className="flex items-center space-x-2">
                <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30 text-xs">
                  This Week
                </Badge>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 sm:space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Card key={i} className="bg-gradient-to-br from-slate-900/50 via-yellow-900/20 to-slate-900/50 backdrop-blur-xl border-yellow-500/20">
                    <CardContent className="p-3 sm:p-4">
                      <div className="animate-pulse flex items-center space-x-3 sm:space-x-4">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-300/20 rounded-full"></div>
                        <div className="flex-1">
                          <div className="h-3 sm:h-4 bg-gray-300/20 rounded w-1/3 mb-1 sm:mb-2"></div>
                          <div className="h-2 sm:h-3 bg-gray-300/20 rounded w-1/4"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : leaderboard.length === 0 ? (
              <Card className="bg-gradient-to-br from-slate-900/50 via-yellow-900/20 to-slate-900/50 backdrop-blur-xl border-yellow-500/20">
                <CardContent className="p-6 sm:p-8 text-center">
                  <Trophy className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 text-yellow-400" />
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">Leaderboard Loading</h3>
                  <p className="text-sm sm:text-base text-gray-300 mb-4">
                    Start participating in the community to see your ranking!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3 sm:space-y-4">
                {leaderboard.map((user, index) => (
                  <Card key={user.id} className="bg-gradient-to-br from-slate-900/50 via-yellow-900/20 to-slate-900/50 backdrop-blur-xl border-yellow-500/20 hover:border-yellow-400/40 transition-all duration-200">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center space-x-3 sm:space-x-4">
                        <div className="flex items-center space-x-2">
                          <div className={`flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full font-bold text-xs sm:text-sm ${
                            index === 0 ? 'bg-yellow-500 text-black' :
                            index === 1 ? 'bg-gray-400 text-black' :
                            index === 2 ? 'bg-orange-600 text-white' :
                            'bg-purple-600 text-white'
                          }`}>
                            {index < 3 ? (
                              index === 0 ? <Crown className="w-3 h-3 sm:w-4 sm:h-4" /> :
                              index === 1 ? <Medal className="w-3 h-3 sm:w-4 sm:h-4" /> :
                              <Award className="w-3 h-3 sm:w-4 sm:h-4" />
                            ) : (
                              index + 1
                            )}
                          </div>
                          <Avatar className="w-8 h-8 sm:w-10 sm:h-10">
                            <AvatarImage src={user.image || ''} />
                            <AvatarFallback className="text-xs sm:text-sm">
                              {(user.name || user.username || 'U')[0].toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
                            <h3 className="font-semibold text-white text-sm sm:text-base truncate">
                              {user.username || user.name || 'Anonymous User'}
                            </h3>
                            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-xs shrink-0">
                              Level {user.level}
                            </Badge>
                          </div>
                          <div className="flex flex-col xs:flex-row xs:items-center xs:space-x-4 space-y-1 xs:space-y-0 text-xs sm:text-sm text-gray-400">
                            <span>{user.points.toLocaleString()} points</span>
                            <span>{user._count?.reviews || 0} reviews</span>
                            <span>{user.badges?.length || 0} badges</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-1">
                          {user.badges?.slice(0, 3).map((badge, badgeIndex) => (
                            <div key={badgeIndex} className={`w-8 h-8 rounded-full flex items-center justify-center ${badge.badge.color}`}>
                              <span className="text-xs">{badge.badge.icon}</span>
                            </div>
                          ))}
                          {user.badges && user.badges.length > 3 && (
                            <div className="text-xs text-gray-400">
                              +{user.badges.length - 3}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Badges Tab */}
          <TabsContent value="badges" className="space-y-3 sm:space-y-4">
            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 xs:gap-0">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Achievement Badges</h2>
              <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-xs w-fit">
                {userBadges.length} Earned
              </Badge>
            </div>

            {!session ? (
              <Card className="bg-gradient-to-br from-slate-900/50 via-green-900/20 to-slate-900/50 backdrop-blur-xl border-green-500/20">
                <CardContent className="p-6 sm:p-8 text-center">
                  <Award className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 text-green-400" />
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">Sign in to View Your Badges</h3>
                  <p className="text-sm sm:text-base text-gray-300 mb-4">
                    Track your achievements and unlock special badges by participating in the community.
                  </p>
                  <Button asChild className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600">
                    <Link href="/auth/signin">Sign In</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : loading ? (
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Card key={i} className="bg-gradient-to-br from-slate-900/50 via-green-900/20 to-slate-900/50 backdrop-blur-xl border-green-500/20">
                    <CardContent className="p-4 sm:p-6">
                      <div className="animate-pulse">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-300/20 rounded-full mx-auto mb-2 sm:mb-3"></div>
                        <div className="h-3 sm:h-4 bg-gray-300/20 rounded w-3/4 mx-auto mb-1 sm:mb-2"></div>
                        <div className="h-2 sm:h-3 bg-gray-300/20 rounded w-full"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-6">
                {/* Badge Progress Widget */}
                <BadgeProgressWidget />
                
                {/* Earned Badges Grid */}
                <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {userBadges.map((userBadge) => (
                  <Card key={userBadge.badge.id} className="bg-gradient-to-br from-slate-900/50 via-green-900/20 to-slate-900/50 backdrop-blur-xl border-green-500/20 hover:border-green-400/40 transition-all duration-200">
                    <CardContent className="p-4 sm:p-6 text-center">
                      <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-full mx-auto mb-3 sm:mb-4 flex items-center justify-center text-xl sm:text-2xl ${userBadge.badge.color}`}>
                        {userBadge.badge.icon}
                      </div>
                      <h3 className="font-semibold text-white mb-2 text-sm sm:text-base">{userBadge.badge.name}</h3>
                      <p className="text-xs sm:text-sm text-gray-300 mb-2 sm:mb-3 line-clamp-2">{userBadge.badge.description}</p>
                      <div className="flex items-center justify-center space-x-1 text-xs text-gray-400">
                        <CheckCircle className="w-3 h-3 text-green-400" />
                        <span>Earned {formatTimeAgo(userBadge.earnedAt)}</span>
                      </div>
                      <Badge className={`mt-2 ${
                        userBadge.badge.category === 'REVIEWER' ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' :
                        userBadge.badge.category === 'SOCIAL' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' :
                        userBadge.badge.category === 'DISCOVERY' ? 'bg-green-500/20 text-green-300 border-green-500/30' :
                        userBadge.badge.category === 'STREAK' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' :
                        'bg-pink-500/20 text-pink-300 border-pink-500/30'
                      }`}>
                        {userBadge.badge.category}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
                
                      {userBadges.length === 0 && (
                        <div className="col-span-full">
                          <Card className="bg-gradient-to-br from-slate-900/50 via-green-900/20 to-slate-900/50 backdrop-blur-xl border-green-500/20">
                            <CardContent className="p-8 text-center">
                              <Target className="w-16 h-16 mx-auto mb-4 text-green-400" />
                              <h3 className="text-xl font-semibold text-white mb-2">No Badges Yet</h3>
                              <p className="text-gray-300 mb-4">
                                Start participating in discussions, polls, and reviews to earn your first badge!
                              </p>
                              <Button 
                                onClick={() => setActiveTab('discussions')}
                                className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                              >
                                Join Discussions
                              </Button>
                            </CardContent>
                          </Card>
                        </div>
                      )}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}