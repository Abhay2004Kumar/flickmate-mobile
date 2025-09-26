'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icons } from '@/components/ui/icons'
import { Search, Film, Tv, Users, Star, TrendingUp, PlayCircle, Menu, X, Bookmark, Settings, LogOut } from 'lucide-react'

interface TrendingContent {
  id: number
  tmdbId: number
  mediaType: string
  media_type: string
  title?: string
  name?: string
  overview?: string
  poster_path?: string
  backdrop_path?: string
  release_date?: string
  first_air_date?: string
  vote_average?: number
}

export default function HomePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [trendingContent, setTrendingContent] = useState<TrendingContent[]>([])
  const [loading, setLoading] = useState(true)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  // Fetch trending content on component mount
  useEffect(() => {
    const fetchTrending = async () => {
      try {
        console.log('Fetching trending content...')
        const response = await fetch('/api/trending?type=all&time=week')
        const data = await response.json()
        
        console.log('Trending API response:', data)
        
        if (data.success) {
          const results = data.data.results || []
          console.log('Setting trending content:', results.slice(0, 8))
          setTrendingContent(results.slice(0, 8)) // Get top 8 items
          setHasMore(results.length > 8)
        } else {
          console.error('API returned error:', data.error)
        }
      } catch (error) {
        console.error('Failed to fetch trending content:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTrending()
  }, [])

  // Load more trending content
  const loadMoreTrending = async () => {
    if (loadingMore || !hasMore) return
    
    setLoadingMore(true)
    try {
      const response = await fetch('/api/trending?type=all&time=week')
      const data = await response.json()
      
      if (data.success) {
        const results = data.data.results || []
        const startIndex = currentPage * 8
        const endIndex = (currentPage + 1) * 8
        const newItems = results.slice(startIndex, endIndex)
        
        if (newItems.length > 0) {
          setTrendingContent(prev => [...prev, ...newItems])
          setCurrentPage(prev => prev + 1)
          setHasMore(endIndex < results.length)
        } else {
          setHasMore(false)
        }
      }
    } catch (error) {
      console.error('Failed to load more trending content:', error)
    } finally {
      setLoadingMore(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-black/10 border-b border-white/10">
        <div className="container-mobile mx-auto py-3 sm:py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Film className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <span className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              FlickMate
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-6">
            <Link href="/movies" className="text-gray-300 hover:text-white transition-colors">
              Movies
            </Link>
            <Link href="/tv-shows" className="text-gray-300 hover:text-white transition-colors">
              TV Shows
            </Link>
            <Link href="/discover" className="text-gray-300 hover:text-white transition-colors">
              Discover
            </Link>
            <Link href="/community" className="text-gray-300 hover:text-white transition-colors">
              Community
            </Link>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden text-white btn-touch"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>

            {status === 'loading' ? (
              <Icons.spinner className="h-6 w-6 animate-spin text-white" />
            ) : session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 sm:h-8 sm:w-8 rounded-full btn-touch">
                    <Avatar className="h-8 w-8 sm:h-7 sm:w-7">
                      <AvatarImage src={session.user?.image || ''} alt={session.user?.name || ''} />
                      <AvatarFallback className="bg-purple-600 text-white text-sm">
                        {session.user?.name?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-72 sm:w-64 bg-gradient-to-br from-slate-900/95 via-purple-900/90 to-slate-900/95 backdrop-blur-xl border-purple-500/20 shadow-2xl shadow-purple-500/10 dropdown-mobile" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal px-4 py-3 sm:px-2 sm:py-2 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-b border-purple-500/20">
                    <div className="flex flex-col space-y-1">
                      <p className="text-base sm:text-sm font-medium leading-none text-white">{session.user?.name}</p>
                      <p className="text-sm sm:text-xs leading-none text-purple-200 truncate">
                        {session.user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-purple-500/20" />
                  <DropdownMenuItem className="text-white hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-pink-600/20 focus:bg-gradient-to-r focus:from-purple-600/20 focus:to-pink-600/20 active:bg-gradient-to-r active:from-purple-600/30 active:to-pink-600/30 transition-all duration-200 border-l-2 border-transparent hover:border-purple-400">
                    <Link href="/profile" className="flex items-center w-full">
                      <Users className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-purple-300" />
                      <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-white hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-pink-600/20 focus:bg-gradient-to-r focus:from-purple-600/20 focus:to-pink-600/20 active:bg-gradient-to-r active:from-purple-600/30 active:to-pink-600/30 transition-all duration-200 border-l-2 border-transparent hover:border-purple-400">
                    <Link href="/watchlist" className="flex items-center w-full">
                      <Bookmark className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-purple-300" />
                      <span>My Watchlist</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-white hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-pink-600/20 focus:bg-gradient-to-r focus:from-purple-600/20 focus:to-pink-600/20 active:bg-gradient-to-r active:from-purple-600/30 active:to-pink-600/30 transition-all duration-200 border-l-2 border-transparent hover:border-purple-400">
                    <Link href="/discover" className="flex items-center w-full">
                      <TrendingUp className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-purple-300" />
                      <span>Discover</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-white hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-pink-600/20 focus:bg-gradient-to-r focus:from-purple-600/20 focus:to-pink-600/20 active:bg-gradient-to-r active:from-purple-600/30 active:to-pink-600/30 transition-all duration-200 border-l-2 border-transparent hover:border-purple-400">
                    <Link href="/settings" className="flex items-center w-full">
                      <Settings className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-purple-300" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-purple-500/20" />
                  <DropdownMenuItem 
                    onClick={() => signOut()}
                    className="text-red-300 hover:bg-gradient-to-r hover:from-red-600/20 hover:to-red-500/20 focus:bg-gradient-to-r focus:from-red-600/20 focus:to-red-500/20 active:bg-gradient-to-r active:from-red-600/30 active:to-red-500/30 cursor-pointer transition-all duration-200 border-l-2 border-transparent hover:border-red-400"
                  >
                    <div className="flex items-center w-full">
                      <LogOut className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-red-400" />
                      <span>Sign Out</span>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center space-x-2">
                <Button variant="ghost" asChild className="text-gray-300 hover:text-white">
                  <Link href="/auth/signin">Sign In</Link>
                </Button>
                <Button asChild className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
                  <Link href="/auth/signup">Sign Up</Link>
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-black/95 backdrop-blur-md border-t border-white/10">
            <div className="container-mobile mx-auto py-4 space-y-2">
              <Link 
                href="/movies" 
                className="block text-gray-300 hover:text-white transition-colors py-3 px-2 rounded-md hover:bg-white/10 btn-touch"
                onClick={() => setIsMenuOpen(false)}
              >
                <Film className="w-5 h-5 inline mr-3" />
                Movies
              </Link>
              <Link 
                href="/tv-shows" 
                className="block text-gray-300 hover:text-white transition-colors py-3 px-2 rounded-md hover:bg-white/10 btn-touch"
                onClick={() => setIsMenuOpen(false)}
              >
                <Tv className="w-5 h-5 inline mr-3" />
                TV Shows
              </Link>
              <Link 
                href="/discover" 
                className="block text-gray-300 hover:text-white transition-colors py-3 px-2 rounded-md hover:bg-white/10 btn-touch"
                onClick={() => setIsMenuOpen(false)}
              >
                <TrendingUp className="w-5 h-5 inline mr-3" />
                Discover
              </Link>
              <Link 
                href="/community" 
                className="block text-gray-300 hover:text-white transition-colors py-3 px-2 rounded-md hover:bg-white/10 btn-touch"
                onClick={() => setIsMenuOpen(false)}
              >
                <Users className="w-5 h-5 inline mr-3" />
                Community
              </Link>
              
              {!session && (
                <div className="pt-4 border-t border-white/10 space-y-2">
                  <Link 
                    href="/auth/signin" 
                    className="block text-gray-300 hover:text-white transition-colors py-3 px-2 rounded-md hover:bg-white/10 btn-touch"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link 
                    href="/auth/signup" 
                    className="block text-purple-400 hover:text-purple-300 transition-colors py-3 px-2 rounded-md hover:bg-purple-500/10 btn-touch"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="container-mobile mx-auto py-12 sm:py-16 md:py-20 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-bold mb-4 sm:mb-6 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent leading-tight">
              Discover Your Next
              <span className="block bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Favorite Story
              </span>
            </h1>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-gray-300 mb-6 sm:mb-8 leading-relaxed px-4 sm:px-0">
              Beyond IMDb - AI-powered recommendations, social features, and a community-driven experience
              for movie and TV enthusiasts.
            </p>
            
            {/* Search Bar */}
            <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto mb-8 sm:mb-12 px-4 sm:px-0">
              <Search className="absolute left-6 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="Search movies, TV shows, actors..."
                value={searchQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                className="pl-12 pr-4 py-4 sm:py-6 text-base sm:text-lg bg-black/20 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500 rounded-full w-full"
              />
            </form>

            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 px-4 sm:px-0">
              <Button size="lg" className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 btn-touch w-full sm:w-auto">
                <PlayCircle className="mr-2 w-5 h-5" />
                Start Exploring
              </Button>
              <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10 btn-touch w-full sm:w-auto">
                <TrendingUp className="mr-2 w-5 h-5" />
                Trending Now
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="container-mobile mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8 sm:mb-12 text-white">
            Why Choose FlickMate?
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300">
                <CardHeader className="pb-3 sm:pb-6">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
                    <feature.icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <CardTitle className="text-white text-lg sm:text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-gray-300 text-sm sm:text-base">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Section */}
      <section className="py-12 sm:py-16 md:py-20 bg-black/20">
        <div className="container-mobile mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 gap-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Trending This Week</h2>
            <Link href="/discover">
              <Button variant="outline" className="border-white/20 text-white hover:bg-white/10 btn-touch w-full sm:w-auto">
                View All
              </Button>
            </Link>
          </div>
          
          <div className="grid-mobile-1 p-0 m-0">
            {loading ? (
              // Loading skeleton
              Array.from({ length: 8 }).map((_, index) => (
                <Card key={index} className="bg-black/20 border-white/10 backdrop-blur-sm overflow-hidden p-0 m-0">
                  <div className="aspect-[2/3] bg-gradient-to-br from-purple-500/10 to-pink-500/10 animate-pulse p-0 m-0" />
                  <CardContent className="p-4">
                    <div className="h-4 bg-white/10 rounded animate-pulse mb-2" />
                    <div className="h-3 bg-white/10 rounded animate-pulse mb-2 w-2/3" />
                    <div className="flex items-center justify-between">
                      <div className="h-5 bg-white/10 rounded animate-pulse w-12" />
                      <div className="h-4 bg-white/10 rounded animate-pulse w-8" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : trendingContent.length > 0 ? (
              trendingContent.map((item, index) => (
                <Card 
                  key={item.id || index} 
                  className="bg-black/20 border-white/10 backdrop-blur-sm hover:bg-black/30 transition-all duration-300 overflow-hidden group cursor-pointer p-0 m-0"
                  onClick={() => {
                    if (item.media_type === 'movie') {
                      router.push(`/movies/${item.id}`)
                    } else if (item.media_type === 'tv') {
                      router.push(`/tv/${item.id}`)
                    }
                  }}
                >
                  <div className="aspect-[2/3] relative overflow-hidden p-0 m-0">
                    {item.poster_path ? (
                      <Image
                        src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                        alt={item.title || item.name || 'Movie poster'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 block p-0 m-0 border-0"
                        style={{ margin: 0, padding: 0 }}
                        fill
                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center p-0 m-0">
                        {item.media_type === 'tv' ? (
                          <Tv className="w-16 h-16 text-white/50" />
                        ) : (
                          <Film className="w-16 h-16 text-white/50" />
                        )}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center p-0 m-0">
                      <PlayCircle className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-white mb-1 truncate">
                      {item.title || item.name}
                    </h3>
                    <p className="text-sm text-gray-400 mb-2">
                      {item.media_type === 'tv' ? 'TV Show' : 'Movie'} • {
                        (() => {
                          const date = item.release_date || item.first_air_date
                          return date ? new Date(date).getFullYear() : 'TBA'
                        })()
                      }
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="bg-purple-500/20 text-purple-300 capitalize">
                        {item.media_type}
                      </Badge>
                      <div className="flex items-center text-yellow-400">
                        <Star className="w-4 h-4 fill-current mr-1" />
                        <span className="text-sm">{item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              // No data fallback
              <div className="col-span-full text-center py-12">
                <p className="text-gray-400 text-lg">No trending content available at the moment.</p>
                <p className="text-gray-500 text-sm mt-2">Please check back later or try refreshing the page.</p>
              </div>
            )}
          </div>
          
          {/* Load More Button */}
          {!loading && trendingContent.length > 0 && hasMore && (
            <div className="flex justify-center mt-8">
              <Button 
                onClick={loadMoreTrending}
                disabled={loadingMore}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3 text-lg font-medium rounded-full shadow-lg transition-all duration-200 hover:scale-105"
              >
                {loadingMore ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Loading...
                  </>
                ) : (
                  'Load More'
                )}
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black/40 backdrop-blur-sm border-t border-white/10">
        <div className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <Link href="/" className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <Film className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  FlickMate
                </span>
              </Link>
              <p className="text-gray-400">
                Your ultimate destination for movie and TV show discovery.
              </p>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-4">Features</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/discover" className="hover:text-white">AI Recommendations</Link></li>
               
              </ul>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-4">Community</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/community/discussions" className="hover:text-white">Discussions</Link></li>
                <li><Link href="/community/polls" className="hover:text-white">Polls & Quizzes</Link></li>
                <li><Link href="/community/leaderboard" className="hover:text-white">Leaderboard</Link></li>
                <li><Link href="/community/badges" className="hover:text-white">Badges</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-white font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/help" className="hover:text-white">Help Center</Link></li>
                <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
                <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-white/10 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; 2025 Abhay Kumar. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

const features = [
  {
    icon: Search,
    title: 'AI-Powered Discovery',
    description: 'Get personalized recommendations based on your mood, time of day, and viewing history using advanced AI.'
  },
  {
    icon: Users,
    title: 'Social Community',
    description: 'Connect with fellow movie lovers, share reviews, and discover what your friends are watching.'
  },
  {
    icon: Star,
    title: 'Verified Reviews',
    description: 'Read authentic reviews from verified users and critics with our gamified review system.'
  },
  {
    icon: Film,
    title: 'Multi-Platform Search',
    description: 'Find where to stream your favorite movies across Netflix, Prime, Disney+, and more.'
  },
  {
    icon: Tv,
    title: 'Comprehensive Database',
    description: 'Explore movies, TV shows, anime, web series, and even YouTube originals in one place.'
  },
  {
    icon: TrendingUp,
    title: 'Smart Analytics',
    description: 'Track your viewing habits, get insights, and discover your viewing patterns.'
  }
]


