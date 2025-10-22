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
import Footer from '@/components/footer'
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
    <div className="min-h-screen bg-flickmate">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-flickmate border-b border-flickmate">
        <div className="container-mobile mx-auto py-4 sm:py-5 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-flickmate-red rounded-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-105 flat">
                <Film className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
            </div>
            <span className="text-xl sm:text-2xl font-bold text-flickmate transition-colors duration-200">
              FlickMate
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-8">
            <Link href="/movies" className="relative text-flickmate-secondary hover:text-flickmate transition-colors duration-200 font-medium group">
              Movies
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-flickmate-red group-hover:w-full transition-all duration-200"></span>
            </Link>
            <Link href="/tv-shows" className="relative text-flickmate-secondary hover:text-flickmate transition-colors duration-200 font-medium group">
              TV Shows
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-flickmate-red group-hover:w-full transition-all duration-200"></span>
            </Link>
            <Link href="/discover" className="relative text-flickmate-secondary hover:text-flickmate transition-colors duration-200 font-medium group">
              Discover
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-flickmate-red group-hover:w-full transition-all duration-200"></span>
            </Link>
            <Link href="/community" className="relative text-flickmate-secondary hover:text-flickmate transition-colors duration-200 font-medium group">
              Community
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-flickmate-red group-hover:w-full transition-all duration-200"></span>
            </Link>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Enhanced Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className={`md:hidden text-flickmate btn-touch relative transition-all duration-300 hover:bg-flickmate-tertiary active:scale-95 ${
                isMenuOpen 
                  ? 'bg-flickmate-tertiary border border-flickmate' 
                  : 'border border-transparent hover:border-flickmate'
              }`}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              <div className="relative">
                {isMenuOpen ? (
                  <X className="w-5 h-5 rotate-0 transition-transform duration-300" />
                ) : (
                  <Menu className="w-5 h-5 rotate-0 transition-transform duration-300" />
                )}
              </div>
            </Button>

            {status === 'loading' ? (
              <Icons.spinner className="h-6 w-6 animate-spin text-white" />
            ) : session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 sm:h-8 sm:w-8 rounded-full btn-touch">
                    <Avatar className="h-8 w-8 sm:h-7 sm:w-7">
                      <AvatarImage src={session.user?.image || ''} alt={session.user?.name || ''} />
                      <AvatarFallback className="bg-flickmate-red text-white text-sm">
                        {session.user?.name?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-72 sm:w-64 bg-flickmate backdrop-blur-xl border-flickmate-secondary/20 shadow-2xl shadow-flickmate-red/10 dropdown-mobile" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal px-4 py-3 sm:px-2 sm:py-2 bg-flickmate-red/10 border-b border-flickmate-secondary/20">
                    <div className="flex flex-col space-y-1">
                      <p className="text-base sm:text-sm font-medium leading-none text-white">{session.user?.name}</p>
                      <p className="text-sm sm:text-xs leading-none text-flickmate-secondary truncate">
                        {session.user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-flickmate-secondary/20" />
                  <DropdownMenuItem className="text-white hover:bg-flickmate-red/10 focus:bg-flickmate-red/10 active:bg-flickmate-red/20 transition-all duration-200 border-l-2 border-transparent hover:border-flickmate-red">
                    <Link href="/profile" className="flex items-center w-full">
                      <Users className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-flickmate-red" />
                      <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-white hover:bg-flickmate-red/10 focus:bg-flickmate-red/10 active:bg-flickmate-red/20 transition-all duration-200 border-l-2 border-transparent hover:border-flickmate-red">
                    <Link href="/watchlist" className="flex items-center w-full">
                      <Bookmark className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-flickmate-red" />
                      <span>My Watchlist</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-white hover:bg-flickmate-red/10 focus:bg-flickmate-red/10 active:bg-flickmate-red/20 transition-all duration-200 border-l-2 border-transparent hover:border-flickmate-red">
                    <Link href="/discover" className="flex items-center w-full">
                      <TrendingUp className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-flickmate-red" />
                      <span>Discover</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-white hover:bg-flickmate-red/10 focus:bg-flickmate-red/10 active:bg-flickmate-red/20 transition-all duration-200 border-l-2 border-transparent hover:border-flickmate-red">
                    <Link href="/settings" className="flex items-center w-full">
                      <Settings className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-flickmate-red" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-flickmate-secondary/20" />
                  <DropdownMenuItem 
                    onClick={() => signOut()}
                    className="text-flickmate-red hover:bg-flickmate-red/10 focus:bg-flickmate-red/10 active:bg-flickmate-red/20 cursor-pointer transition-all duration-200 border-l-2 border-transparent hover:border-flickmate-red"
                  >
                    <div className="flex items-center w-full">
                      <LogOut className="w-5 h-5 sm:w-4 sm:h-4 mr-3 text-flickmate-red" />
                      <span>Sign Out</span>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild className="btn-flickmate-primary px-6 py-2 font-semibold">
                <Link href="/auth/signup">Get Started</Link>
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Menu Backdrop */}
        {isMenuOpen && (
          <div 
            className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40 top-[72px]"
            onClick={() => setIsMenuOpen(false)}
          />
        )}

        {/* Enhanced Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden fixed inset-x-0 top-[72px] z-50 bg-flickmate border-t border-flickmate">
            <div className="container mx-auto px-4 py-6 max-h-[calc(100vh-72px)] overflow-y-auto">
              {/* Menu Header */}
              <div className="mb-6 pb-4 border-b border-flickmate">
                <h3 className="text-flickmate font-semibold text-lg flex items-center gap-2">
                  <div className="w-6 h-6 bg-flickmate-red rounded-lg flex items-center justify-center flat">
                    <Menu className="w-3 h-3 text-white" />
                  </div>
                  Navigation
                </h3>
              </div>

              {/* Navigation Links */}
              <nav className="space-y-2 mb-6">
                <Link 
                  href="/movies" 
                  className="group flex items-center gap-4 text-flickmate-secondary hover:text-flickmate transition-all duration-300 py-4 px-4 rounded-lg hover:bg-flickmate-tertiary btn-touch active:scale-95 border border-transparent hover:border-flickmate"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <div className="w-10 h-10 bg-flickmate-tertiary rounded-lg flex items-center justify-center group-hover:bg-flickmate-red transition-all duration-300 flat">
                    <Film className="w-5 h-5 text-flickmate-red group-hover:text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-base">Movies</div>
                    <div className="text-xs text-flickmate-muted group-hover:text-flickmate-secondary">Discover amazing films</div>
                  </div>
                  <div className="w-6 h-6 bg-flickmate-tertiary rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 flat">
                    <svg className="w-3 h-3 text-flickmate-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>

                <Link 
                  href="/tv-shows" 
                  className="group flex items-center gap-4 text-flickmate-secondary hover:text-flickmate transition-all duration-300 py-4 px-4 rounded-lg hover:bg-flickmate-tertiary btn-touch active:scale-95 border border-transparent hover:border-flickmate"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <div className="w-10 h-10 bg-flickmate-tertiary rounded-lg flex items-center justify-center group-hover:bg-flickmate-red transition-all duration-300 flat">
                    <Tv className="w-5 h-5 text-flickmate-red group-hover:text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-base">TV Shows</div>
                    <div className="text-xs text-flickmate-muted group-hover:text-flickmate-secondary">Binge-worthy series</div>
                  </div>
                  <div className="w-6 h-6 bg-flickmate-tertiary rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 flat">
                    <svg className="w-3 h-3 text-flickmate-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>

                <Link 
                  href="/discover" 
                  className="group flex items-center gap-4 text-flickmate-secondary hover:text-flickmate transition-all duration-300 py-4 px-4 rounded-lg hover:bg-flickmate-tertiary btn-touch active:scale-95 border border-transparent hover:border-flickmate"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <div className="w-10 h-10 bg-flickmate-tertiary rounded-lg flex items-center justify-center group-hover:bg-flickmate-red transition-all duration-300 flat">
                    <TrendingUp className="w-5 h-5 text-flickmate-red group-hover:text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-base">Discover</div>
                    <div className="text-xs text-flickmate-muted group-hover:text-flickmate-secondary">AI-powered recommendations</div>
                  </div>
                  <div className="w-6 h-6 bg-flickmate-tertiary rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 flat">
                    <svg className="w-3 h-3 text-flickmate-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>

                <Link 
                  href="/community" 
                  className="group flex items-center gap-4 text-flickmate-secondary hover:text-flickmate transition-all duration-300 py-4 px-4 rounded-lg hover:bg-flickmate-tertiary btn-touch active:scale-95 border border-transparent hover:border-flickmate"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <div className="w-10 h-10 bg-flickmate-tertiary rounded-lg flex items-center justify-center group-hover:bg-flickmate-red transition-all duration-300 flat">
                    <Users className="w-5 h-5 text-flickmate-red group-hover:text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-base">Community</div>
                    <div className="text-xs text-flickmate-muted group-hover:text-flickmate-secondary">Connect with movie lovers</div>
                  </div>
                  <div className="w-6 h-6 bg-flickmate-tertiary rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 flat">
                    <svg className="w-3 h-3 text-flickmate-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              </nav>

              {/* Quick Actions */}
              <div className="mb-6">
                <h4 className="text-flickmate-muted text-sm font-medium mb-3 px-2">Quick Actions</h4>
                <div className="grid grid-cols-2 gap-3">
                  <Link 
                    href="/search" 
                    className="group flex flex-col items-center gap-2 py-4 px-3 rounded-lg bg-flickmate-secondary border border-flickmate hover:border-flickmate-text-muted btn-touch active:scale-95 transition-all duration-300 flat"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <div className="w-8 h-8 bg-flickmate-tertiary rounded-lg flex items-center justify-center flat">
                      <Search className="w-4 h-4 text-flickmate-red" />
                    </div>
                    <span className="text-sm font-medium text-flickmate-secondary group-hover:text-flickmate">Search</span>
                  </Link>
                  
                  <Link 
                    href="/watchlist" 
                    className="group flex flex-col items-center gap-2 py-4 px-3 rounded-lg bg-flickmate-secondary border border-flickmate hover:border-flickmate-text-muted btn-touch active:scale-95 transition-all duration-300 flat"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <div className="w-8 h-8 bg-flickmate-tertiary rounded-lg flex items-center justify-center flat">
                      <Bookmark className="w-4 h-4 text-flickmate-red" />
                    </div>
                    <span className="text-sm font-medium text-flickmate-secondary group-hover:text-flickmate">Watchlist</span>
                  </Link>
                </div>
              </div>
              
              {/* Account Section */}
              {!session && (
                <div className="pt-4 border-t border-flickmate">
                  <Link 
                    href="/auth/signup" 
                    className="group flex items-center justify-center gap-3 bg-flickmate-red hover:bg-flickmate-red-hover text-white py-4 px-6 rounded-lg font-semibold btn-touch active:scale-95 transition-colors duration-300 flat"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Star className="w-5 h-5" />
                    Get Started Free
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="container-mobile mx-auto py-16 sm:py-20 md:py-24 text-center relative z-10">
          <div className="max-w-5xl mx-auto">
            <div className="relative mb-8 sm:mb-12">
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold mb-6 sm:mb-8 text-flickmate leading-tight">
                Discover Your Next
                <span className="block text-flickmate">
                  Favorite Story
                </span>
              </h1>
            </div>
            
            <p className="text-lg sm:text-xl md:text-2xl text-flickmate-secondary mb-8 sm:mb-12 leading-relaxed max-w-3xl mx-auto px-4 sm:px-0">
              AI-powered recommendations, social features, and a community-driven experience
              for movie and TV enthusiasts.
            </p>
            
            {/* Enhanced Search Bar */}
            <form onSubmit={handleSearch} className="relative max-w-3xl mx-auto mb-10 sm:mb-16 px-4 sm:px-0">
              <div className="relative group">
                <Search className="absolute left-6 sm:left-6 top-1/2 transform -translate-y-1/2 text-flickmate-muted group-focus-within:text-flickmate-red w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-200 z-10" />
                <Input
                  type="text"
                  placeholder="Search movies, TV shows, actors..."
                  value={searchQuery}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                  className="pl-14 sm:pl-16 pr-6 py-5 sm:py-6 text-base sm:text-lg bg-flickmate-tertiary border-flickmate text-flickmate placeholder:text-flickmate-muted focus:border-flickmate-red rounded-lg w-full transition-all duration-200 relative z-10 flat"
                />
              </div>
            </form>

            <div className="flex flex-col sm:flex-row justify-center gap-4 sm:gap-6 px-4 sm:px-0">
              <Button 
                size="lg" 
                className="btn-flickmate-primary btn-touch w-full sm:w-auto px-8 py-4 text-lg font-semibold transition-colors duration-200"
                onClick={() => {
                  const trendingSection = document.getElementById('trending-section')
                  if (trendingSection) {
                    trendingSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                }}
              >
                <PlayCircle className="mr-3 w-6 h-6" />
                Start Exploring Trending Now
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="btn-flickmate-secondary btn-touch w-full sm:w-auto px-8 py-4 text-lg font-semibold transition-all duration-200"
                onClick={() => router.push('/search')}
              >
                <TrendingUp className="mr-3 w-6 h-6" />
                Browse All
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 sm:py-20 md:py-24 relative">
        <div className="container-mobile mx-auto relative z-10">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6 text-flickmate">
              Why Choose FlickMate?
            </h2>
            <p className="text-lg sm:text-xl text-flickmate-secondary max-w-2xl mx-auto">
              Experience the future of movie and TV show discovery with our cutting-edge features
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="group card-flickmate hover:bg-flickmate-tertiary transition-all duration-300 hover:border-flickmate-text-muted"
              >
                <CardHeader className="pb-4 sm:pb-6">
                  <div className="relative mb-4 sm:mb-6">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-flickmate-red rounded-lg flex items-center justify-center mb-4 group-hover:scale-105 transition-transform duration-300 flat">
                      <feature.icon className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
                    </div>
                  </div>
                  <CardTitle className="text-flickmate text-xl sm:text-2xl font-bold transition-colors duration-300">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-flickmate-secondary text-base sm:text-lg leading-relaxed transition-colors duration-300">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Section */}
      <section id="trending-section" className="py-16 sm:py-20 md:py-24 bg-flickmate-secondary relative">
        <div className="container-mobile mx-auto relative z-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 sm:mb-12 gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-flickmate mb-2">Trending This Week</h2>
              <p className="text-flickmate-secondary text-lg">Discover what everyone&apos;s watching right now</p>
            </div>
            <Link href="/discover">
              <Button variant="outline" className="btn-flickmate-secondary btn-touch w-full sm:w-auto px-6 py-3 transition-all duration-200">
                View All
              </Button>
            </Link>
          </div>
          
          <div className="grid-mobile-1 p-0 m-0">
            {loading ? (
              // Enhanced Loading skeleton
              Array.from({ length: 8 }).map((_, index) => (
                <Card key={index} className="card-flickmate overflow-hidden p-0 m-0 animate-pulse">
                  <div className="aspect-[2/3] bg-flickmate-tertiary relative overflow-hidden rounded-t-lg p-0 m-0">
                    <div className="absolute inset-0 animate-shimmer" />
                  </div>
                  <CardContent className="p-4 sm:p-5">
                    <div className="h-5 bg-flickmate-tertiary rounded-lg animate-pulse mb-3" />
                    <div className="h-4 bg-flickmate-tertiary rounded animate-pulse mb-3 w-2/3" />
                    <div className="flex items-center justify-between">
                      <div className="h-6 bg-flickmate-tertiary rounded-full animate-pulse w-16" />
                      <div className="h-5 bg-flickmate-tertiary rounded-full animate-pulse w-12" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : trendingContent.length > 0 ? (
              trendingContent.map((item, index) => (
                <Card 
                  key={item.id || index} 
                  className="group card-flickmate hover:bg-flickmate-tertiary hover:border-flickmate-text-muted transition-all duration-300 overflow-hidden cursor-pointer p-0 m-0 hover:scale-105"
                  onClick={() => {
                    if (item.media_type === 'movie') {
                      router.push(`/movies/${item.id}`)
                    } else if (item.media_type === 'tv') {
                      router.push(`/tv/${item.id}`)
                    }
                  }}
                >
                  <div className="aspect-[2/3] relative overflow-hidden rounded-t-lg p-0 m-0">
                    {item.poster_path ? (
                      <Image
                        src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                        alt={item.title || item.name || 'Movie poster'}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 block p-0 m-0 border-0"
                        style={{ margin: 0, padding: 0 }}
                        fill
                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                      />
                    ) : (
                      <div className="w-full h-full bg-flickmate-tertiary flex items-center justify-center p-0 m-0">
                        {item.media_type === 'tv' ? (
                          <Tv className="w-16 h-16 text-flickmate-muted" />
                        ) : (
                          <Film className="w-16 h-16 text-flickmate-muted" />
                        )}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-flickmate/60 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center p-0 m-0">
                      <div className="bg-flickmate-red rounded-full p-3 flat">
                        <PlayCircle className="w-8 h-8 text-white" />
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-4 sm:p-5">
                    <h3 className="font-bold text-flickmate mb-2 line-clamp-2 text-base sm:text-lg transition-colors duration-300">
                      {item.title || item.name}
                    </h3>
                    <p className="text-sm text-flickmate-muted mb-3 transition-colors duration-300">
                      {item.media_type === 'tv' ? 'TV Show' : 'Movie'} • {
                        (() => {
                          const date = item.release_date || item.first_air_date
                          return date ? new Date(date).getFullYear() : 'TBA'
                        })()
                      }
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="bg-flickmate-tertiary text-flickmate-secondary capitalize border border-flickmate font-medium flat">
                        {item.media_type}
                      </Badge>
                      {item.vote_average && (
                        <div className="flex items-center text-yellow-400 bg-flickmate-tertiary rounded-full px-2 py-1 flat">
                          <Star className="w-3 h-3 fill-current mr-1" />
                          <span className="text-sm font-medium">{item.vote_average.toFixed(1)}</span>
                        </div>
                      )}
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
            <div className="flex justify-center mt-12">
              <Button 
                onClick={loadMoreTrending}
                disabled={loadingMore}
                className="btn-flickmate-primary px-10 py-4 text-lg font-semibold transition-colors duration-200"
              >
                {loadingMore ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Loading more content...
                  </>
                ) : (
                  'Load More Content'
                )}
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <Footer />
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
  // {
  //   icon: Film,
  //   title: 'Multi-Platform Search',
  //   description: 'Find where to stream your favorite movies across Netflix, Prime, Disney+, and more.'
  // },
  {
    icon: Tv,
    title: 'Comprehensive Database',
    description: 'Explore movies, TV shows and web series in one place.'
  }
]


