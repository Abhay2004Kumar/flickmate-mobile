'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { 
  Settings, 
  User, 
  Shield, 
  Bell, 
  Palette, 
  Globe, 
  Download, 
  Trash2, 
  LogOut, 
  Save, 
  ArrowLeft, 
  Film, 
  Eye, 
  EyeOff,
  Camera,
  AlertTriangle,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Smartphone,
  Mail
} from 'lucide-react'
import Link from 'next/link'

interface UserSettings {
  profile: {
    name: string
    email: string
    bio: string
    location: string
    avatar: string
  }
  preferences: {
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
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }
    
    if (session) {
      loadSettings()
    }
  }, [session, status, router])

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/settings')
      const data = await response.json()
      
      if (data.success) {
        setSettings(data.data)
      } else {
        console.error('Failed to load settings:', data.error)
        // Fallback to default settings if API fails
        const defaultSettings: UserSettings = {
          profile: {
            name: session?.user?.name || 'User',
            email: session?.user?.email || 'user@example.com',
            bio: '',
            location: '',
            avatar: session?.user?.image || ''
          },
          preferences: {
            language: 'en',
            region: 'US',
            timezone: 'America/New_York',
            theme: 'dark',
            autoplay: true,
            notifications: true,
            emailNotifications: false,
            maturityFilter: false,
            preferredQuality: 'hd'
          },
          privacy: {
            profileVisibility: 'public',
            watchlistVisibility: 'public',
            showWatchHistory: true,
            allowRecommendations: true
          },
          notifications: {
            newReleases: true,
            watchlistUpdates: true,
            friendActivity: false,
            systemUpdates: true,
            emailDigest: false,
            pushNotifications: true
          }
        }
        setSettings(defaultSettings)
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
    } finally {
      setLoading(false)
    }
  }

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
        alert('Settings saved successfully!')
      } else {
        throw new Error(data.error || 'Failed to save settings')
      }
    } catch (error) {
      console.error('Failed to save settings:', error)
      alert('Failed to save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const updateProfile = (field: string, value: any) => {
    if (!settings) return
    setSettings({
      ...settings,
      profile: {
        ...settings.profile,
        [field]: value
      }
    })
  }

  const updatePreferences = (field: string, value: any) => {
    if (!settings) return
    setSettings({
      ...settings,
      preferences: {
        ...settings.preferences,
        [field]: value
      }
    })
  }

  const updatePrivacy = (field: string, value: any) => {
    if (!settings) return
    setSettings({
      ...settings,
      privacy: {
        ...settings.privacy,
        [field]: value
      }
    })
  }

  const updateNotifications = (field: string, value: any) => {
    if (!settings) return
    setSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        [field]: value
      }
    })
  }

  const deleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') {
      alert('Please type DELETE to confirm')
      return
    }
    
    try {
      // TODO: Implement account deletion API
      console.log('Deleting account')
      await signOut({ callbackUrl: '/' })
    } catch (error) {
      console.error('Failed to delete account:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-16 bg-white/10 rounded-lg mb-8"></div>
            <div className="grid lg:grid-cols-4 gap-8">
              <div className="h-64 bg-white/10 rounded-lg"></div>
              <div className="lg:col-span-3 h-96 bg-white/10 rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Settings className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-4">Settings not found</h1>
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
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button 
              onClick={() => router.back()}
              variant="ghost" 
              size="sm"
              className="text-white hover:bg-white/10"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Film className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                FlickMate
              </span>
            </Link>
          </div>
          
          <Button onClick={saveSettings} disabled={saving} className="bg-green-600 hover:bg-green-700">
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center mb-8">
          <Settings className="w-8 h-8 mr-3 text-purple-400" />
          <h1 className="text-4xl font-bold text-white">Settings</h1>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-black/40 max-w-2xl">
            <TabsTrigger value="profile" className="text-white data-[state=active]:bg-purple-600">
              <User className="w-4 h-4 mr-2" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="preferences" className="text-white data-[state=active]:bg-purple-600">
              <Palette className="w-4 h-4 mr-2" />
              Preferences
            </TabsTrigger>
            <TabsTrigger value="privacy" className="text-white data-[state=active]:bg-purple-600">
              <Shield className="w-4 h-4 mr-2" />
              Privacy
            </TabsTrigger>
            <TabsTrigger value="notifications" className="text-white data-[state=active]:bg-purple-600">
              <Bell className="w-4 h-4 mr-2" />
              Notifications
            </TabsTrigger>
          </TabsList>

          {/* Profile Settings */}
          <TabsContent value="profile" className="space-y-6">
            <Card className="bg-black/30 border-white/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-white">Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <Avatar className="w-24 h-24 border-4 border-purple-500/50">
                      <AvatarImage src={settings.profile.avatar} alt={settings.profile.name} />
                      <AvatarFallback className="bg-gradient-to-br from-purple-600 to-pink-600 text-white text-2xl">
                        {settings.profile.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <Button
                      size="sm"
                      className="absolute -bottom-1 -right-1 rounded-full w-8 h-8 p-0 bg-purple-600 hover:bg-purple-700"
                    >
                      <Camera className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex-1 space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name" className="text-white">Full Name</Label>
                        <Input
                          id="name"
                          value={settings.profile.name}
                          onChange={(e) => updateProfile('name', e.target.value)}
                          className="bg-black/20 border-white/20 text-white"
                        />
                      </div>
                      <div>
                        <Label htmlFor="email" className="text-white">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={settings.profile.email}
                          onChange={(e) => updateProfile('email', e.target.value)}
                          className="bg-black/20 border-white/20 text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="bio" className="text-white">Bio</Label>
                      <Textarea
                        id="bio"
                        value={settings.profile.bio}
                        onChange={(e) => updateProfile('bio', e.target.value)}
                        className="bg-black/20 border-white/20 text-white"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="location" className="text-white">Location</Label>
                      <Input
                        id="location"
                        value={settings.profile.location}
                        onChange={(e) => updateProfile('location', e.target.value)}
                        className="bg-black/20 border-white/20 text-white"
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
                <CardTitle className="text-white">General Preferences</CardTitle>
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
                <CardTitle className="text-white">Privacy Settings</CardTitle>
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
                      <p className="text-sm text-gray-400">Allow others to see what you've watched</p>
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

            {/* Danger Zone */}
            <Card className="bg-red-900/20 border-red-500/20 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-red-400 flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">Sign out of all devices</Label>
                    <p className="text-sm text-gray-400">Sign out of your account on all other devices</p>
                  </div>
                  <Button variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out All
                  </Button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-white">Delete account</Label>
                    <p className="text-sm text-gray-400">Permanently delete your account and all data</p>
                  </div>
                  <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10">
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete Account
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-900 border-red-500/20">
                      <DialogHeader>
                        <DialogTitle className="text-red-400 flex items-center">
                          <AlertTriangle className="w-5 h-5 mr-2" />
                          Delete Account
                        </DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <p className="text-gray-300">
                          This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
                        </p>
                        <div>
                          <Label className="text-white">Type <strong>DELETE</strong> to confirm:</Label>
                          <Input
                            value={deleteConfirmation}
                            onChange={(e) => setDeleteConfirmation(e.target.value)}
                            className="bg-black/20 border-white/20 text-white"
                            placeholder="DELETE"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDeleteDialog(false)} className="border-white/20 text-white hover:bg-white/10">
                          Cancel
                        </Button>
                        <Button 
                          onClick={deleteAccount}
                          disabled={deleteConfirmation !== 'DELETE'}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          Delete Account
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}