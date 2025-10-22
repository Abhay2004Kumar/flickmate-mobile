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
      const response = await fetch('/api/user/activity')
      const data = await response.json()
      
      if (data.success) {
        setRecentActivity(data.data)
      } else {
        console.error('Failed to fetch recent activity:', data.error)
        setRecentActivity([])
      }
    } catch (error) {
      console.error('Failed to fetch recent activity:', error)
      setRecentActivity([])
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signup')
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
      <div className="min-h-screen bg-flickmate">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-64 bg-flickmate-tertiary rounded-lg mb-8"></div>
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="h-48 bg-flickmate-tertiary rounded-lg"></div>
                <div className="h-64 bg-flickmate-tertiary rounded-lg"></div>
              </div>
              <div className="space-y-6">
                <div className="h-32 bg-flickmate-tertiary rounded-lg"></div>
                <div className="h-48 bg-flickmate-tertiary rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-flickmate flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-flickmate-text-muted mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-flickmate mb-4">Profile not found</h1>
          <Button onClick={() => router.back()} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-flickmate">
      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-flickmate-secondary/80 border-b border-flickmate">
        <div className="container-mobile mx-auto py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Button 
              onClick={() => router.back()}
              variant="ghost" 
              size="sm"
            >
              <ArrowLeft className="w-4 h-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-flickmate-red rounded-lg flex items-center justify-center">
                <Film className="w-3 h-3 sm:w-5 sm:h-5 text-white" />
              </div>
              <span className="text-lg sm:text-xl font-bold text-flickmate">
                FlickMate
              </span>
            </Link>
          </div>
          
          <div className="flex items-center">
            <Link href="/settings">
              <Button variant="ghost" size="sm">
                <Settings className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Settings</span>
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="container-mobile mx-auto py-4 sm:py-6 md:py-8">
        {/* Profile Header */}
        <Card className="profile-header-flickmate shadow-xl mb-6 sm:mb-8">
          <CardContent className="p-4 sm:p-6 md:p-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
              <div className="relative">
                <Avatar className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 border-4 border-flickmate-red/50">
                  <AvatarImage src={profile.image} alt={profile.name} />
                  <AvatarFallback className="bg-flickmate-red text-white text-2xl sm:text-3xl md:text-4xl">
                    {profile.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <Button
                  size="sm"
                  className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 rounded-full w-7 h-7 sm:w-8 sm:h-8 p-0"
                >
                  <Camera className="w-3 h-3 sm:w-4 sm:h-4" />
                </Button>
              </div>
              
              <div className="flex-1 space-y-4">
                {editing ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name" className="form-label-flickmate">Name</Label>
                      <Input
                        id="name"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="input-flickmate"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bio" className="form-label-flickmate">Bio</Label>
                      <Textarea
                        id="bio"
                        value={editForm.bio}
                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                        className="input-flickmate"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="location" className="form-label-flickmate">Location</Label>
                      <Input
                        id="location"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        className="input-flickmate"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleSaveProfile} size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                      <Button onClick={() => setEditing(false)} variant="outline" size="sm">
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <h1 className="text-3xl font-bold text-flickmate">{profile.name}</h1>
                        <p className="text-flickmate-text-muted">{profile.email}</p>
                      </div>
                      <Button onClick={() => setEditing(true)} variant="outline" size="sm">
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Profile
                      </Button>
                    </div>
                    
                    {profile.bio && (
                      <p className="text-flickmate-text-secondary">{profile.bio}</p>
                    )}
                    
                    <div className="flex flex-wrap gap-4 text-sm text-flickmate-text-muted">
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
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="profile-stat-flickmate">
                <CardContent className="p-6 text-center">
                  <Film className="w-8 h-8 text-flickmate-red mx-auto mb-2" />
                  <div className="profile-stat-number">{profile.stats.moviesWatched}</div>
                  <div className="profile-stat-label">Movies Watched</div>
                </CardContent>
              </Card>
              
              <Card className="profile-stat-flickmate">
                <CardContent className="p-6 text-center">
                  <Tv className="w-8 h-8 text-flickmate-red mx-auto mb-2" />
                  <div className="profile-stat-number">{profile.stats.showsWatched}</div>
                  <div className="profile-stat-label">Shows Watched</div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="card-flickmate">
              <CardHeader>
                <CardTitle className="text-flickmate flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentActivity.length > 0 ? (
                  recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center gap-4 p-4 bg-flickmate-tertiary rounded-lg">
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
                          <div className="w-full h-full bg-flickmate-border rounded flex items-center justify-center text-flickmate-text-muted">
                            {activity.media_type === 'movie' ? <Film className="w-6 h-6" /> : <Tv className="w-6 h-6" />}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 text-flickmate font-medium">
                          {getActivityIcon(activity.type)}
                          <span className="capitalize">{activity.type.replace('_', ' ')}</span>
                          <span className="text-flickmate-text-muted">•</span>
                          <span>{activity.title}</span>
                          {activity.rating && (
                            <>
                              <span className="text-flickmate-text-muted">•</span>
                              <div className="flex items-center text-yellow-400">
                                <Star className="w-4 h-4 fill-current mr-1" />
                                {activity.rating}/10
                              </div>
                            </>
                          )}
                        </div>
                        <div className="text-sm text-flickmate-text-muted">
                          {new Date(activity.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <BarChart3 className="w-12 h-12 text-flickmate-text-muted mx-auto mb-4" />
                    <p className="text-flickmate-text-muted">No recent activity yet</p>
                    <p className="text-sm text-flickmate-text-secondary">Start watching movies and TV shows to see your activity here!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card className="card-flickmate">
              <CardHeader>
                <CardTitle className="text-flickmate flex items-center">
                  <Trophy className="w-5 h-5 mr-2" />
                  Quick Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-flickmate-text-muted">Watchlist</span>
                  <span className="text-flickmate font-semibold">{profile.stats.watchlistCount} items</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-flickmate-text-muted">Reviews</span>
                  <span className="text-flickmate font-semibold">{profile.stats.reviewsCount} written</span>
                </div>
              </CardContent>
            </Card>

            {/* Favorite Genres */}
            <Card className="card-flickmate">
              <CardHeader>
                <CardTitle className="text-flickmate flex items-center">
                  <Heart className="w-5 h-5 mr-2" />
                  Favorite Genres
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {profile.stats.favoriteGenres.map((genre) => (
                    <Badge key={genre} variant="secondary">
                      {genre}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="space-y-3">
              <Link href="/watchlist">
                <Button className="w-full">
                  <Bookmark className="w-4 h-4 mr-2" />
                  View Watchlist
                </Button>
              </Link>
              
              <Link href="/discover">
                <Button variant="outline" className="w-full">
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