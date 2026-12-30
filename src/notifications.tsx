import { useEffect, useRef, useState } from 'react'
import { Linking, Platform, Text } from 'react-native'
import { isRunningInExpoGo } from 'expo'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import { Card, useApp, useData, useTask } from './core'
import { Button, styles as s } from './ui'
import { signInLink } from './google'

const projectId = Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId || process.env.EXPO_PUBLIC_EAS_PROJECT_ID
const supported = Platform.OS !== 'web' && !isRunningInExpoGo() && Device.isDevice && (Platform.OS === 'android' || !!projectId)

export function useNotificationLinks() {
  const { go, user } = useApp()
  const navigate = useRef(go)
  navigate.current = go
  const signedIn = useRef(!!user)
  signedIn.current = !!user
  useEffect(() => {
    if (Platform.OS === 'web') return
    let active = true
    const open = (url?: string | null) => {
      if (active && url === signInLink && !isRunningInExpoGo()) navigate.current(signedIn.current ? 'Profile' : 'Sign in')
      if (active && url === 'flickmate://notifications') navigate.current('Notifications')
    }
    const sub = Linking.addEventListener('url', (event) => open(event.url))
    void Linking.getInitialURL().then(open).catch(() => {})
    return () => { active = false; sub.remove() }
  }, [])
  useEffect(() => {
    if (!supported || !user) return
    let active = true
    let subscription: { remove: () => void } | undefined
    void import('expo-notifications').then((n) => {
      if (!active) return
      n.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
        }),
      })
      const handle = (event: import('expo-notifications').NotificationResponse | null) => {
        if (event?.notification.request.content.data?.screen === 'Notifications') {
          navigate.current('Notifications')
          n.clearLastNotificationResponse()
        }
      }
      subscription = n.addNotificationResponseReceivedListener(handle)
      handle(n.getLastNotificationResponse())
    }).catch(() => {})
    return () => { active = false; subscription?.remove() }
  }, [user?.id])
}

export function DeviceAlerts() {
  const { notify } = useApp()
  const { send, busy } = useTask()
  const [pending, setPending] = useState(false)
  const config = useData<{ enabled: boolean; registered: boolean; fcm: boolean }>(supported ? 'devices' : null)
  const enabled = config.data?.registered
  const native = Platform.OS === 'android' && config.data?.fcm
  if (!config.data?.enabled || (!native && !projectId)) return null
  async function toggle() {
    setPending(true)
    try {
      if (enabled) {
        if (await send('devices', undefined, 'DELETE')) await config.refetch()
        return
      }
      const n = await import('expo-notifications')
      if (Platform.OS === 'android') {
        await n.setNotificationChannelAsync('releases', { name: 'New releases', importance: n.AndroidImportance.HIGH })
      }
      const existing = await n.getPermissionsAsync()
      const permission = existing.granted ? existing : await n.requestPermissionsAsync()
      if (!permission.granted) {
        notify('Allow notifications in your device settings to receive release alerts.')
        return
      }
      const register = () => native ? n.getDevicePushTokenAsync() : n.getExpoPushTokenAsync({ projectId })
      // Firebase can still be initializing when the system permission dialog closes.
      const token = await register().catch(async () => {
        await new Promise((resolve) => setTimeout(resolve, 1500))
        return register()
      })
      if (await send('devices', { token: token.data })) {
        await config.refetch()
        notify('Release alerts are enabled on this device.')
      }
    } catch {
      notify('Could not get a notification token. Check your connection and retry.')
    } finally {
      setPending(false)
    }
  }
  return (
    <Card>
      <Text style={s.label}>Release alerts on this device</Text>
      <Text style={s.note}>Get an alert when a title you follow is released. Manage notification preferences in Settings.</Text>
      <Button icon="bell" hot={!enabled} disabled={pending || busy} label={enabled ? 'Turn off alerts' : 'Enable release alerts'} press={() => void toggle()} />
    </Card>
  )
}
