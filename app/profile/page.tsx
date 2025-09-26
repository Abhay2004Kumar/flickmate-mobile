'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

import { 
  User, 
  Edit, 
  Camera, 
  Star, 
  Film, 
  Tv, 
  Calendar, 
  Clock, 
  Heart, 
  Bookmark,
  Trophy,
  BarChart3,
  Settings,
  ArrowLeft,
  Save,
  X
} from 'lucide-react'
import Link from 'next/link'

interface UserProfile {
  id: string
  name: string
  email: string
  image?: string
  bio?: string
  location?: string
  joinedAt: string
  stats: {
    moviesWatched: number
    showsWatched: number
    totalHours: number
    favoriteGenres: string[]
    watchlistCount: number
    reviewsCount: number
  }
  preferences: {
    favoriteGenres: string[]
    preferredLanguages: string[]
    maturityRating: string
  }
}

interface RecentActivity {
  id: string
  type: 'watched' | 'rated' | 'added_to_watchlist' | 'reviewed'
  title: string
  poster_path?: string
  media_type: 'movie' | 'tv'
  timestamp: string
  rating?: number
}

export default function ProfilePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    bio: '',
    location: ''
  })

  const fetchProfile = useCallback(async () => {
    try {
      const response = await fetch('/api/profile')
      const data = await response.json()
      
      if (data.success) {
        setProfile(data.data)
        setEditForm({
          name: data.data.name,
          bio: data.data.bio || '',
          location: data.data.location || ''
        })
      } else {
        console.error('Failed to fetch profile:', data.error)
        // Fallback to session data if API fails
        const fallbackProfile: UserProfile = {
          id: session?.user?.id || '1',
          name: session?.user?.name || 'Movie Enthusiast',
          email: session?.user?.email || 'user@example.com',
          image: session?.user?.image || undefined,
          bio: '',
          location: '',
          joinedAt: '2024-01-15',
          stats: {
            moviesWatched: 0,
            showsWatched: 0,
            totalHours: 0,
            favoriteGenres: [],
            watchlistCount: 0,
            reviewsCount: 0
          },
          preferences: {
            favoriteGenres: [],
            preferredLanguages: ['English'],
            maturityRating: 'PG-13'
          }
        }
        setProfile(fallbackProfile)
        setEditForm({
          name: fallbackProfile.name,
          bio: fallbackProfile.bio || '',
          location: fallbackProfile.location || ''
        })
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error)
    } finally {
      setLoading(false)
    }
  }, [session])

  const fetchRecentActivity = useCallback(async () => {
    try {
      // TODO: Replace with actual API call
      const mockActivity: RecentActivity[] = [
        {
          id: '1',
          type: 'watched',
          title: 'The Dark Knight',
          poster_path: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
          media_type: 'movie',
          timestamp: '2024-12-20T10:30:00Z',
          rating: 9
        },
        {
          id: '2',
          type: 'added_to_watchlist',
          title: 'Stranger Things',
          poster_path: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
          media_type: 'tv',
          timestamp: '2024-12-19T15:20:00Z'
        },
        {
          id: '3',
          type: 'rated',
          title: 'Inception',
          poster_path: '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
          media_type: 'movie',
          timestamp: '2024-12-18T20:45:00Z',
          rating: 8
        }
      ]
      
      setRecentActivity(mockActivity)
    } catch (error) {
      console.error('Failed to fetch recent activity:', error)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }
    
    if (session) {
      fetchProfile()
      fetchRecentActivity()
    }
  }, [session, status, router, fetchProfile, fetchRecentActivity])

  const handleSaveProfile = async () => {
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editForm.name,
          bio: editForm.bio,
          location: editForm.location
        })
      })

      const data = await response.json()

      if (data.success) {
        // Update local state on successful save
        if (profile) {
          setProfile({
            ...profile,
            name: editForm.name,
            bio: editForm.bio,
            location: editForm.location
          })
        }
        setEditing(false)
        alert('Profile updated successfully!')
      } else {
        throw new Error(data.error || 'Failed to save profile')
      }
    } catch (error) {
      console.error('Failed to save profile:', error)
      alert('Failed to save profile. Please try again.')
    }
  }

  const getImageUrl = (path: string) => {
    return path ? `https://image.tmdb.org/t/p/w200${path}` : null
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'watched': return <Film className="w-4 h-4" />
      case 'rated': return <Star className="w-4 h-4" />
      case 'added_to_watchlist': return <Bookmark className="w-4 h-4" />
      case 'reviewed': return <Edit className="w-4 h-4" />
      default: return <Film className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-64 bg-white/10 rounded-lg mb-8"></div>
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="h-48 bg-white/10 rounded-lg"></div>
                <div className="h-64 bg-white/10 rounded-lg"></div>
              </div>
              <div className="space-y-6">
                <div className="h-32 bg-white/10 rounded-lg"></div>
                <div className="h-48 bg-white/10 rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-4">Profile not found</h1>
          <Button onClick={() => router.back()} variant="outline" className="border-white/20 text-white hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-black/20 border-b border-white/10">
        <div className="container-mobile mx-auto py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Button 
              onClick={() => router.back()}
              variant="ghost" 
              size="sm"
              className="text-white hover:bg-white/10 btn-touch"
            >
              <ArrowLeft className="w-4 h-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Film className="w-3 h-3 sm:w-5 sm:h-5 text-white" />
              </div>
              <span className="text-lg sm:text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                FlickMate
              </span>
            </Link>
          </div>
          
          <div className="flex items-center">
            <Link href="/settings">
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 btn-touch">
                <Settings className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Settings</span>
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="container-mobile mx-auto py-4 sm:py-6 md:py-8">
        {/* Profile Header */}
        <Card className="bg-black/30 border-white/20 backdrop-blur-md shadow-xl mb-6 sm:mb-8">
          <CardContent className="p-4 sm:p-6 md:p-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
              <div className="relative">
                <Avatar className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 border-4 border-purple-500/50">
                  <AvatarImage src={profile.image} alt={profile.name} />
                  <AvatarFallback className="bg-gradient-to-br from-purple-600 to-pink-600 text-white text-2xl sm:text-3xl md:text-4xl">
                    {profile.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <Button
                  size="sm"
                  className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 rounded-full w-7 h-7 sm:w-8 sm:h-8 p-0 bg-purple-600 hover:bg-purple-700 btn-touch"
                >
                  <Camera className="w-3 h-3 sm:w-4 sm:h-4" />
                </Button>
              </div>
              
              <div className="flex-1 space-y-4">
                {editing ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name" className="text-white">Name</Label>
                      <Input
                        id="name"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="bg-black/20 border-white/20 text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bio" className="text-white">Bio</Label>
                      <Textarea
                        id="bio"
                        value={editForm.bio}
                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                        className="bg-black/20 border-white/20 text-white"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="location" className="text-white">Location</Label>
                      <Input
                        id="location"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        className="bg-black/20 border-white/20 text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleSaveProfile} size="sm" className="bg-green-600 hover:bg-green-700">
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                      <Button onClick={() => setEditing(false)} variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <h1 className="text-3xl font-bold text-white">{profile.name}</h1>
                        <p className="text-gray-400">{profile.email}</p>
                      </div>
                      <Button onClick={() => setEditing(true)} variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Profile
                      </Button>
                    </div>
                    
                    {profile.bio && (
                      <p className="text-gray-300">{profile.bio}</p>
                    )}
                    
                    <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                      {profile.location && (
                        <span className="flex items-center">
                          <User className="w-4 h-4 mr-1" />
                          {profile.location}
                        </span>
                      )}
                      <span className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        Joined {formatDate(profile.joinedAt)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Stats Cards */}
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="bg-black/30 border-white/20 backdrop-blur-md">
                <CardContent className="p-6 text-center">
                  <Film className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-white">{profile.stats.moviesWatched}</div>
                  <div className="text-sm text-gray-400">Movies Watched</div>
                </CardContent>
              </Card>
              
              <Card className="bg-black/30 border-white/20 backdrop-blur-md">
                <CardContent className="p-6 text-center">
                  <Tv className="w-8 h-8 text-pink-400 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-white">{profile.stats.showsWatched}</div>
                  <div className="text-sm text-gray-400">Shows Watched</div>
                </CardContent>
              </Card>
              
              <Card className="bg-black/30 border-white/20 backdrop-blur-md">
                <CardContent className="p-6 text-center">
                  <Clock className="w-8 h-8 text-green-400 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-white">{profile.stats.totalHours}h</div>
                  <div className="text-sm text-gray-400">Hours Watched</div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="bg-black/30 border-white/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-4 p-4 bg-black/20 rounded-lg">
                    <div className="w-12 h-12 flex-shrink-0">
                      {activity.poster_path ? (
                        <Image
                          src={getImageUrl(activity.poster_path) || '/placeholder-poster.jpg'}
                          alt={activity.title}
                          className="w-full h-full object-cover rounded"
                          width={48}
                          height={48}
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-600 rounded flex items-center justify-center">
                          {activity.media_type === 'movie' ? <Film className="w-6 h-6" /> : <Tv className="w-6 h-6" />}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-white font-medium">
                        {getActivityIcon(activity.type)}
                        <span className="capitalize">{activity.type.replace('_', ' ')}</span>
                        <span className="text-gray-400">•</span>
                        <span>{activity.title}</span>
                        {activity.rating && (
                          <>
                            <span className="text-gray-400">•</span>
                            <div className="flex items-center text-yellow-400">
                              <Star className="w-4 h-4 fill-current mr-1" />
                              {activity.rating}/10
                            </div>
                          </>
                        )}
                      </div>
                      <div className="text-sm text-gray-400">
                        {new Date(activity.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card className="bg-black/30 border-white/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Trophy className="w-5 h-5 mr-2" />
                  Quick Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Watchlist</span>
                  <span className="text-white font-semibold">{profile.stats.watchlistCount} items</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Reviews</span>
                  <span className="text-white font-semibold">{profile.stats.reviewsCount} written</span>
                </div>
              </CardContent>
            </Card>

            {/* Favorite Genres */}
            <Card className="bg-black/30 border-white/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Heart className="w-5 h-5 mr-2" />
                  Favorite Genres
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {profile.stats.favoriteGenres.map((genre) => (
                    <Badge key={genre} className="bg-purple-600/20 text-purple-300 hover:bg-purple-600/30">
                      {genre}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="space-y-3">
              <Link href="/watchlist">
                <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white">
                  <Bookmark className="w-4 h-4 mr-2" />
                  View Watchlist
                </Button>
              </Link>
              
              <Link href="/discover">
                <Button variant="outline" className="w-full border-white/20 text-white hover:bg-white/10">
                  <Film className="w-4 h-4 mr-2" />
                  Discover Movies
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}