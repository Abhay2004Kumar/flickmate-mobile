'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession, signOut } from 'next-auth/react'
import {useQueryClient} from '@tanstack/react-query'
import {genreList} from '@/lib/discovery'
import {toast} from 'sonner'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  Settings, 
  User, 
  Shield, 
  Bell, 
  Palette, 
  LogOut,
  Save,
  ArrowLeft,
  Moon,
  Sun,
  Smartphone
} from 'lucide-react'

interface UserSettings {
  profile: {
    name: string
    email: string
    bio: string
    location: string
    avatar: string
  }
  preferences: {
    favoriteGenres:string[]
    language: string
    region: string
    timezone: string
    theme: 'light' | 'dark' | 'system'
    autoplay: boolean
    notifications: boolean
    emailNotifications: boolean
    maturityFilter: boolean
    preferredQuality: string
  }
  privacy: {
    profileVisibility: 'public' | 'friends' | 'private'
    watchlistVisibility: 'public' | 'friends' | 'private'
    showWatchHistory: boolean
    allowRecommendations: boolean
  }
  notifications: {
    newReleases: boolean
    watchlistUpdates: boolean
    friendActivity: boolean
    systemUpdates: boolean
    emailDigest: boolean
    pushNotifications: boolean
  }
}

const languages = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'zh', label: 'Chinese' }
]

const regions = [
  {value:"IN",label:"India"},
  { value: 'US', label: 'United States' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'CA', label: 'Canada' },
  { value: 'AU', label: 'Australia' },
  { value: 'DE', label: 'Germany' },
  { value: 'FR', label: 'France' },
  { value: 'ES', label: 'Spain' },
  { value: 'IT', label: 'Italy' },
  { value: 'JP', label: 'Japan' },
  { value: 'BR', label: 'Brazil' }
]

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const client=useQueryClient()
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const loadSettings = useCallback(async () => {
    try {
      const response = await fetch('/api/settings')
      const data = await response.json()
      
      if (data.success) {
        setSettings(data.data)
      } else {
        console.error('Failed to load settings:', data.error)
setSettings(null)
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signup')
      return
    }
    
    if (session) {
      loadSettings()
    }
  }, [session, status, router, loadSettings])

  const saveSettings = async () => {
    if (!settings) return
    
    setSaving(true)
    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings)
      })

      const data = await response.json()

      if (data.success) {
        // Show success message
        toast.success('Settings saved');client.invalidateQueries()
      } else {
        throw new Error(data.error || 'Failed to save settings')
      }
    } catch (error) {
      console.error('Failed to save settings:', error)
      toast.error('Unable to save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const updateProfile = (field: string, value: string) => {
    if (!settings) return
    setSettings({
      ...settings,
      profile: {
        ...settings.profile,
        [field]: value
      }
    })
  }

  const updatePreferences = (field: string, value: string | boolean | string[]) => {
    if (!settings) return
    setSettings({
      ...settings,
      preferences: {
        ...settings.preferences,
        [field]: value
      }
    })
  }

  const updatePrivacy = (field: string, value: unknown) => {
    if (!settings) return
    setSettings({
      ...settings,
      privacy: {
        ...settings.privacy,
        [field]: value
      }
    })
  }

  const updateNotifications = (field: string, value: boolean) => {
    if (!settings) return
    setSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        [field]: value
      }
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-flickmate">
        <div className="frame account-page">
          <div className="animate-pulse">
            <div className="h-16 bg-flickmate-tertiary rounded-lg mb-8"></div>
            <div className="grid lg:grid-cols-4 gap-8">
              <div className="h-64 bg-flickmate-tertiary rounded-lg"></div>
              <div className="lg:col-span-3 h-96 bg-flickmate-tertiary rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="min-h-screen bg-flickmate flex items-center justify-center">
        <div className="text-center">
          <Settings className="w-16 h-16 text-flickmate-muted mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-flickmate mb-4">Settings not found</h1>
          <Button onClick={() => router.back()} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="frame account-page">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <div className="kicker">Account</div>
            <h1 className="text-4xl font-bold text-flickmate">Settings</h1>
          </div>
          <Button onClick={saveSettings} disabled={saving} className="bg-primary hover:bg-primary/80 text-white">
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        <Tabs defaultValue="profile" className="tabs-flickmate space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 max-w-2xl h-auto">
            <TabsTrigger value="profile">
              <User className="w-4 h-4 mr-2" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="preferences">
              <Palette className="w-4 h-4 mr-2" />
              Preferences
            </TabsTrigger>
            <TabsTrigger value="privacy">
              <Shield className="w-4 h-4 mr-2" />
              Privacy
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="w-4 h-4 mr-2" />
              Notifications
            </TabsTrigger>
          </TabsList>

          {/* Profile Settings */}
          <TabsContent value="profile" className="space-y-6">
            <Card className="settings-section-flickmate">
              <CardHeader>
                <CardTitle className="settings-title-flickmate">Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-6 max-sm:flex-col">
                  <div className="relative">
                    <Avatar className="w-24 h-24 border-4 border-flickmate-red/50">
                      <AvatarImage src={settings.profile.avatar} alt={settings.profile.name} />
                      <AvatarFallback className="bg-flickmate-red text-white text-2xl">
                        {settings.profile.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                  </div>
                  <div className="flex-1 w-full min-w-0 space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name" className="form-label-flickmate">Full Name</Label>
                        <Input
                          id="name"
                          value={settings.profile.name}
                          onChange={(e) => updateProfile('name', e.target.value)}
                          className="input-flickmate"
                        />
                      </div>
                      <div>
                        <Label htmlFor="email" className="form-label-flickmate">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={settings.profile.email}
                          readOnly
                          className="input-flickmate"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="bio" className="form-label-flickmate">Bio</Label>
                      <Textarea
                        id="bio"
                        value={settings.profile.bio}
                        onChange={(e) => updateProfile('bio', e.target.value)}
                        className="input-flickmate"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="location" className="form-label-flickmate">Location</Label>
                      <Input
                        id="location"
                        value={settings.profile.location}
                        onChange={(e) => updateProfile('location', e.target.value)}
                        className="input-flickmate"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Preferences */}
          <TabsContent value="preferences" className="space-y-6">
            <Card className="bg-black/30 border-white/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Favorite genres</CardTitle><div className="actions mt-3">{Object.values(genreList).map(g=>{const list=settings.preferences.favoriteGenres||[],active=list.includes(g);return <button key={g} className="chip" aria-pressed={active} onClick={()=>updatePreferences("favoriteGenres",active?list.filter(v=>v!==g):[...list,g])}>{g}</button>})}</div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-white">Language</Label>
                    <Select value={settings.preferences.language} onValueChange={(value) => updatePreferences('language', value)}>
                      <SelectTrigger className="bg-black/20 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-white">Region</Label>
                    <Select value={settings.preferences.region} onValueChange={(value) => updatePreferences('region', value)}>
                      <SelectTrigger className="bg-black/20 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {regions.map((region) => (
                          <SelectItem key={region.value} value={region.value}>{region.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-white">Theme</Label>
                    <Select value={settings.preferences.theme} onValueChange={(value) => updatePreferences('theme', value)}>
                      <SelectTrigger className="bg-black/20 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">
                          <div className="flex items-center">
                            <Sun className="w-4 h-4 mr-2" />
                            Light
                          </div>
                        </SelectItem>
                        <SelectItem value="dark">
                          <div className="flex items-center">
                            <Moon className="w-4 h-4 mr-2" />
                            Dark
                          </div>
                        </SelectItem>
                        <SelectItem value="system">
                          <div className="flex items-center">
                            <Smartphone className="w-4 h-4 mr-2" />
                            System
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-white">Video Quality</Label>
                    <Select value={settings.preferences.preferredQuality} onValueChange={(value) => updatePreferences('preferredQuality', value)}>
                      <SelectTrigger className="bg-black/20 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto</SelectItem>
                        <SelectItem value="4k">4K UHD</SelectItem>
                        <SelectItem value="hd">1080p HD</SelectItem>
                        <SelectItem value="sd">720p</SelectItem>
                        <SelectItem value="low">480p</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white">Auto-play trailers</Label>
                      <p className="text-sm text-gray-400">Automatically play trailers when browsing</p>
                    </div>
                    <Switch
                      checked={settings.preferences.autoplay}
                      onCheckedChange={(checked) => updatePreferences('autoplay', checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white">Maturity filter</Label>
                      <p className="text-sm text-gray-400">Hide mature content by default</p>
                    </div>
                    <Switch
                      checked={settings.preferences.maturityFilter}
                      onCheckedChange={(checked) => updatePreferences('maturityFilter', checked)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy */}
          <TabsContent value="privacy" className="space-y-6">
            <Card className="bg-black/30 border-white/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Privacy Settings</CardTitle><p className='subtitle text-sm'>Friends are people you follow who follow you back. Public posts, reviews and shared collections remain visible under your display name.</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-white">Profile Visibility</Label>
                    <Select value={settings.privacy.profileVisibility} onValueChange={(value) => updatePrivacy('profileVisibility', value)}>
                      <SelectTrigger className="bg-black/20 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">Public</SelectItem>
                        <SelectItem value="friends">Friends Only</SelectItem>
                        <SelectItem value="private">Private</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-white">Watchlist Visibility</Label>
                    <Select value={settings.privacy.watchlistVisibility} onValueChange={(value) => updatePrivacy('watchlistVisibility', value)}>
                      <SelectTrigger className="bg-black/20 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">Public</SelectItem>
                        <SelectItem value="friends">Friends Only</SelectItem>
                        <SelectItem value="private">Private</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white">Show watch history</Label>
                      <p className="text-sm text-gray-400">Allow others to see what you&apos;ve watched</p>
                    </div>
                    <Switch
                      checked={settings.privacy.showWatchHistory}
                      onCheckedChange={(checked) => updatePrivacy('showWatchHistory', checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white">Allow recommendations</Label>
                      <p className="text-sm text-gray-400">Use your data to suggest content</p>
                    </div>
                    <Switch
                      checked={settings.privacy.allowRecommendations}
                      onCheckedChange={(checked) => updatePrivacy('allowRecommendations', checked)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications */}
          <TabsContent value="notifications" className="space-y-6">
            <Card className="bg-black/30 border-white/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Notification Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">New releases</Label>
                    <p className="text-sm text-gray-400">Get notified about new movies and shows</p>
                  </div>
                  <Switch
                    checked={settings.notifications.newReleases}
                    onCheckedChange={(checked) => updateNotifications('newReleases', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">Watchlist updates</Label>
                    <p className="text-sm text-gray-400">Notifications when watchlist items are available</p>
                  </div>
                  <Switch
                    checked={settings.notifications.watchlistUpdates}
                    onCheckedChange={(checked) => updateNotifications('watchlistUpdates', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">Friend activity</Label>
                    <p className="text-sm text-gray-400">See what your friends are watching</p>
                  </div>
                  <Switch
                    checked={settings.notifications.friendActivity}
                    onCheckedChange={(checked) => updateNotifications('friendActivity', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">System updates</Label>
                    <p className="text-sm text-gray-400">Important app updates and maintenance</p>
                  </div>
                  <Switch
                    checked={settings.notifications.systemUpdates}
                    onCheckedChange={(checked) => updateNotifications('systemUpdates', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">Email digest</Label>
                    <p className="text-sm text-gray-400">Weekly summary of recommendations</p>
                  </div>
                  <Switch
                    checked={settings.notifications.emailDigest}
                    onCheckedChange={(checked) => updateNotifications('emailDigest', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">Push notifications</Label>
                    <p className="text-sm text-gray-400">Receive notifications on your device</p>
                  </div>
                  <Switch
                    checked={settings.notifications.pushNotifications}
                    onCheckedChange={(checked) => updateNotifications('pushNotifications', checked)}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="actions"><Button variant="outline" onClick={()=>signOut({callbackUrl:"/"})}><LogOut/>Sign out</Button><a href="/contact">Contact support about account deletion</a></div></TabsContent>
        </Tabs>
      </div>
  )
}