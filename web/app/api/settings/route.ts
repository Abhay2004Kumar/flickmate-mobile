import { z } from 'zod'
import { territories } from '@/lib/catalog'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Interfaces for settings data
interface MoodPreferences {
  location?: string
  theme?: string
  autoplay?: boolean
  enableNotifications?: boolean
  emailNotifications?: boolean
  maturityFilter?: boolean
  preferredQuality?: string
  privacy?: {
    profileVisibility?: string
    watchlistVisibility?: string
    showWatchHistory?: boolean
    allowRecommendations?: boolean
  }
  notificationSettings?: {
    newReleases?: boolean
    watchlistUpdates?: boolean
    friendActivity?: boolean
    systemUpdates?: boolean
    emailDigest?: boolean
    pushNotifications?: boolean
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID not available' }, { status: 400 })
    }

    // Fetch user and their preferences from database
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        preferences: true,
      },
    })

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    // Get saved preferences or use defaults
    const moodPrefs = (user.preferences?.moodPreferences as MoodPreferences) || {}

    const settingsData = {
      profile: {
        name: user.name || 'User',
        email: user.email,
        bio: user.bio || '',
        location: moodPrefs.location || '',
        avatar: user.image || '',
      },
      preferences: {
        language: user.preferences?.preferredLanguages?.[0] || 'en',
        region: user.preferences?.region || 'IN',
        timezone: 'America/New_York',
        theme: moodPrefs.theme || 'dark',
        autoplay: moodPrefs.autoplay !== undefined ? moodPrefs.autoplay : true,
        notifications: moodPrefs.enableNotifications !== undefined ? moodPrefs.enableNotifications : true,
        emailNotifications: moodPrefs.emailNotifications !== undefined ? moodPrefs.emailNotifications : false,
        maturityFilter: moodPrefs.maturityFilter !== undefined ? moodPrefs.maturityFilter : false,
        preferredQuality: moodPrefs.preferredQuality || 'hd',
        favoriteGenres: user.preferences?.favoriteGenres || [],
        dislikedGenres: user.preferences?.dislikedGenres || [],
      },
      privacy: moodPrefs.privacy || {
        profileVisibility: 'public',
        watchlistVisibility: 'private',
        showWatchHistory: false,
        allowRecommendations: true,
      },
      notifications: moodPrefs.notificationSettings || {
        newReleases: true,
        watchlistUpdates: true,
        friendActivity: false,
        systemUpdates: true,
        emailDigest: false,
        pushNotifications: true,
      },
    }

    return NextResponse.json({
      success: true,
      data: settingsData,
    })
  } catch (error) {
    console.error('Settings fetch error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const scope = z.enum(['public', 'private', 'friends'])
    const strings = z.array(z.string().max(60)).max(60).optional()
    const parsed = z
      .object({
        profile: z.object({
          name: z.string().trim().min(1).max(100),
          bio: z.string().max(2000),
          location: z.string().max(120).optional(),
        }),
        preferences: z.object({
          language: z.string().max(20),
          region: z.string().refine((x) => Object.hasOwn(territories, x)),
          favoriteGenres: strings,
          dislikedGenres: strings,
          preferredLanguages: strings,
          theme: z.string().max(20),
          autoplay: z.boolean(),
          notifications: z.boolean(),
          emailNotifications: z.boolean(),
          maturityFilter: z.boolean(),
          preferredQuality: z.string().max(20),
        }),
        privacy: z.object({
          profileVisibility: scope,
          watchlistVisibility: scope,
          showWatchHistory: z.boolean(),
          allowRecommendations: z.boolean(),
        }),
        notifications: z.record(z.string().max(40), z.boolean()),
      })
      .safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid settings' }, { status: 400 })
    const { profile, preferences, privacy, notifications } = parsed.data
    const userId = session.user.id || session.user.email

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID not available' }, { status: 400 })
    }

    const current = await prisma.userPreferences.findUnique({ where: { userId } })
    // Update user profile information in database
    await prisma.user.update({
      where: { id: userId },
      data: {
        name: profile.name,
        bio: profile.bio,

        // Note: email updates require special handling with verification
      },
    })

    // Update or create user preferences
    await prisma.userPreferences.upsert({
      where: { userId: userId },
      update: {
        region: preferences.region,
        ...(current?.region !== preferences.region ? { subscriptions: [] } : {}),
        favoriteGenres: preferences.favoriteGenres || [],
        dislikedGenres: preferences.dislikedGenres || [],
        preferredLanguages: preferences.preferredLanguages || [preferences.language || 'en'],
        // Store other preferences as JSON if needed
        moodPreferences: {
          ...((current?.moodPreferences as Record<string, string>) || {}),
          location: profile.location || '',
          theme: preferences.theme,
          autoplay: preferences.autoplay,
          enableNotifications: preferences.notifications,
          emailNotifications: preferences.emailNotifications,
          maturityFilter: preferences.maturityFilter,
          preferredQuality: preferences.preferredQuality,
          privacy: privacy,
          notificationSettings: notifications,
        },
      },
      create: {
        userId: userId,
        region: preferences.region,
        ...(current?.region !== preferences.region ? { subscriptions: [] } : {}),
        favoriteGenres: preferences.favoriteGenres || [],
        dislikedGenres: preferences.dislikedGenres || [],
        preferredLanguages: preferences.preferredLanguages || [preferences.language || 'en'],
        moodPreferences: {
          ...((current?.moodPreferences as Record<string, string>) || {}),
          location: profile.location || '',
          theme: preferences.theme,
          autoplay: preferences.autoplay,
          enableNotifications: preferences.notifications,
          emailNotifications: preferences.emailNotifications,
          maturityFilter: preferences.maturityFilter,
          preferredQuality: preferences.preferredQuality,
          privacy: privacy,
          notificationSettings: notifications,
        },
      },
    })

    const updatedSettings = { profile, preferences, privacy, notifications }

    return NextResponse.json({
      success: true,
      message: 'Settings updated successfully',
      data: updatedSettings,
    })
  } catch (error) {
    console.error('Settings update error:', error)
    return NextResponse.json({ success: false, error: 'Failed to update settings' }, { status: 500 })
  }
}
