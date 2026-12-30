import { Failure, readResponse } from './http'
import React, { createContext, useCallback, useContext, useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TextInput,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Image,
  RefreshControl,
  type TextInputProps,
} from 'react-native'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'
import * as SecureStore from 'expo-secure-store'
import { api, validApi, type Title } from './api'
import { Button, red, styles as s, Pending } from './ui'
import { useWatchlist } from './watchlist'
import { LaunchScreen } from './launch'

import { keyFor } from './models/catalog'

export const BootContext = createContext<{ markHomeReady: () => void }>({ markHomeReady: () => {} })

export type User = { id: string; name: string; username: string; email: string; image?: string; role: string }
type Login = { token: string; user: User }
export type Route = { name: string; id?: string; item?: Title; tab?: string }
type Session = {
  user?: User
  token?: string
  login: (value?: Login) => Promise<void>
  go: (name: string, id?: string, tab?: string) => void
  back: () => void
  open: (item: Title) => void
  guest: ReturnType<typeof useWatchlist>
  notify: (message: string) => void
}
const AppContext = createContext<Session | null>(null)
export const useApp = () => useContext(AppContext)!
const storage = 'flickmate.session.v1.' + api.replace(/[^A-Za-z0-9._-]/g, '_')
const native = Platform.OS !== 'web'
let previewToken: string | undefined
async function store(value?: string) {
  if (!native) {
    previewToken = value
    return
  }
  if (value) await SecureStore.setItemAsync(storage, value)
  else await SecureStore.deleteItemAsync(storage)
}
async function request(path: string, token?: string, method = 'GET', body?: unknown, signal?: AbortSignal) {
  if (!validApi)
    throw new Failure('Configure a secure HTTPS server for FlickMate.')
  const controller = new AbortController(),
    abort = () => controller.abort()
  signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, 35000)
  try {
    const r = await fetch(api + '/api/' + path, {
      signal: controller.signal,
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return await readResponse(r)
  } catch (e) {
    if (e instanceof Failure) throw e
    throw new Failure(
      controller.signal.aborted
        ? 'Request timed out. Please retry.'
        : 'Unable to reach FlickMate. Check your connection and retry.',
    )
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
export function Root({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { staleTime: 30000, retry: false, gcTime: 180000 } } }),
  )
  const [auth, setAuth] = useState<Login>(),
    [ready, setReady] = useState(false),
    [homeReady, setHomeReady] = useState(false),
    [launchDone, setLaunchDone] = useState(false),
    [error, setError] = useState(''),
    [attempt, retry] = useState(0)
  const markHomeReady = useCallback(() => setHomeReady(true), [])
  const finishLaunch = useCallback(() => setLaunchDone(true), [])
  const [stack, setStack] = useState<Route[]>([{ name: 'Home' }])
  const [message, notify] = useState('')
  const guest = useWatchlist()

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => notify(''), 4200)
    return () => clearTimeout(timer)
  }, [message])
  async function login(value?: Login) {
    await store(value?.token)

    client.clear()
    setAuth(value)
    setReady(true)
    setError('')
    setStack((old) => (!value ? [{ name: 'Home' }] : old.at(-1)?.name === 'Sign in' ? old.slice(0, -1) : old))
  }
  useEffect(() => {
    let live = true
    ;(async () => {
      try {
        const token = native ? await SecureStore.getItemAsync(storage) : previewToken
        const user = token ? (await request('auth/session', token)).user : undefined
        if (live) {
          if (user) setAuth({ user, token: token! })
          setReady(true)
        }
      } catch (e) {
        if (live) {
          if (e instanceof Failure && e.status === 401) await login()
          else setError('Unable to restore your session.')
        }
      }
    })()
    return () => {
      live = false
    }
  }, [attempt])
  const push = (route: Route) => setStack((prev) => [...prev.slice(-19), route])
  const back = () => setStack((old) => (old.length > 1 ? old.slice(0, -1) : [{ name: 'Home' }]))
  const go = (name: string, id?: string, tab?: string) => push({ name, id, tab })
  const open = (item: Title) => push({ name: 'Title', item })
  return (
    <QueryClientProvider client={client}>
      <AppContext.Provider value={{ ...auth, login, go, back, open, guest, notify }}>
        <Nav.Provider
          value={{
            stack,
            route: stack[stack.length - 1],
            depth: stack.length,
            reset: (name) => setStack([{ name }]),
          }}
        >
          <BootContext.Provider value={{ markHomeReady }}>
            {ready ? children : null}
          </BootContext.Provider>
          {!launchDone && (
            <LaunchScreen
              ready={ready}
              homeReady={homeReady}
              error={error}
              onRetry={() => {
                setError('')
                retry((n) => n + 1)
              }}
              onGuest={() => void login()}
              onDone={finishLaunch}
            />
          )}
          {!!message && (
            <Pressable
              onPress={() => notify('')}
              style={{
                position: 'absolute',
                bottom: 80,
                left: 18,
                right: 18,
                padding: 16,
                borderRadius: 16,
                backgroundColor: '#39232d',
                borderColor: '#984958',
                borderWidth: 1,
              }}
            >
              <Text accessibilityLiveRegion="polite" style={s.label}>
                {message}
              </Text>
            </Pressable>
          )}
        </Nav.Provider>
      </AppContext.Provider>
    </QueryClientProvider>
  )
}
export const Nav = createContext<{
  stack: Route[]
  route: Route
  depth: number
  reset: (name: string) => void
}>(null!)
export function useData<T = any>(path?: string | null) {
  const { token, user, login, notify } = useApp()
  return useQuery<T, Failure>({
    queryKey: [user?.id || 'guest', path],
    enabled: !!path,
    queryFn: async ({ signal }) => {
      try {
        return await request(path!, token, 'GET', undefined, signal)
      } catch (e) {
        if (e instanceof Failure && e.status === 401 && token && !signal.aborted) {
          await login()
          notify('Session expired. Sign in again.')
        }
        throw e
      }
    },
  })
}
export function useTask() {
  const { token, go, notify, login } = useApp(),
    client = useQueryClient()
  const [busy, setBusy] = useState(false),
    working = useRef(false)
  async function send(path: string, body?: unknown, method = 'POST', success?: string) {
    if (working.current) return
    if (!token && !/^(auth\/|contact)/.test(path)) {
      go('Sign in')
      return
    }
    working.current = true
    setBusy(true)
    try {
      const data = await request(path, token, method, body)
      const domain = path.split('/')[0]
      const affected: Record<string, string[]> = {
        reviews: ['reviews', 'review-actions', 'verdict', 'social', 'profile', 'personal'],
        'review-actions': ['reviews', 'review-actions', 'social'],
        verdict: ['verdict', 'reviews', 'social', 'personal', 'profile'],
        watchlist: ['watchlist', 'watched', 'favorites', 'profile', 'personal', 'collections'],
        social: ['social'],
        collections: ['collections'],
        discussions: ['discussions', 'social'],
        replies: ['discussions', 'social'],
        polls: ['polls'],
        quiz: ['quiz'],
        reminders: ['reminders'],
        settings: ['settings', 'profile', 'social', 'streaming', 'personal'],
        streaming: ['streaming', 'settings', 'personal'],
      }
      const targets = affected[domain]
      if (targets) {
        const sections = new Set([...targets, 'user', 'badges', 'leaderboard', 'community'])
        void client.invalidateQueries({
          predicate: (q) => {
            const route = String(q.queryKey[1])
            if (route.startsWith('verdict?keys=')) {
              const data = body as { key?: string; movieId?: number; tvShowId?: number } | undefined
              const key =
                data?.key ||
                (data?.movieId ? 'movie:' + data.movieId : data?.tvShowId ? 'tv:' + data.tvShowId : null)
              return (
                !!key &&
                (domain === 'verdict' || domain === 'reviews') &&
                route.slice('verdict?keys='.length).split(',').includes(key)
              )
            }
            return sections.has(route.split(/[/?]/)[0])
          },
        })
      }
      if (data.newBadges?.length) notify('Badge earned · ' + data.newBadges.join(', '))
      else if (success) notify(success)
      return data
    } catch (e) {
      if (e instanceof Failure && e.status === 401 && token) await login()
      notify(e instanceof Error ? e.message : 'Try again.')
    } finally {
      working.current = false
      setBusy(false)
    }
  }
  return { send, busy }
}
export function useLibrary(item: Title) {
  const { guest, user } = useApp(),
    task = useTask()
  const list = useData(user ? 'watchlist' : null)
  const saved = user
    ? list.data?.data?.some((x: any) => x.media_type === item.mediaType && x.id === item.id)
    : guest.items.some((x) => keyFor(x) === keyFor(item))
  const change = (state: string) => task.send('watchlist/' + item.id, { type: item.mediaType, state }, 'PUT')
  return {
    saved: !!saved,
    ready: user ? !!list.data && !task.busy : guest.ready,
    error: user ? list.error?.message || '' : guest.error,
    change,
    toggle: () => void (user ? change(saved ? 'remove' : 'save') : guest.toggle(item)),
  }
}
export function media(row: any): Title {
  if (row.mediaType) return row
  const date = row.release_date || row.first_air_date || null
  return {
    id: row.id,
    mediaType: row.media_type,
    title: row.title || row.name || 'Untitled',
    year: date ? Number(date.slice(0, 4)) : null,
    releaseDate: date,
    posterPath: row.poster_path,
    posterUrl: row.poster_path ? 'https://image.tmdb.org/t/p/w342' + row.poster_path : null,
    backdropPath: row.backdrop_path,
    backdropUrl: row.backdrop_path ? 'https://image.tmdb.org/t/p/w780' + row.backdrop_path : null,
    overview: row.overview || '',
    voteAverage: 0,
    genreIds: row.genre_ids || [],
  }
}
export const format = (v: string) => v.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase())
export const selectOne = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v])
type Children = { children: React.ReactNode }
export function Page({ title, children }: { title?: string } & Children) {
  const client = useQueryClient(),
    [refresh, setRefresh] = useState(false)
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={s.content}
      refreshControl={
        <RefreshControl
          tintColor={red}
          refreshing={refresh}
          onRefresh={() => {
            setRefresh(true)
            void client.refetchQueries({ type: 'active' }).finally(() => setRefresh(false))
          }}
        />
      }
    >
      {title && <Text style={s.title}>{title}</Text>}
      {children}
    </ScrollView>
  )
}
export const Row = ({ children }: Children) => <View style={[s.row, { flexWrap: 'wrap' }]}>{children}</View>
export const Card = ({ children }: Children) => (
  <View
    style={{
      padding: 16,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: '#292934',
      backgroundColor: '#13141b',
      gap: 12,
    }}
  >
    {children}
  </View>
)
export function Field({
  label,
  value,
  change,
  multi,
  ...props
}: { label: string; value: string; change: (v: string) => void; multi?: boolean } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        placeholderTextColor="#878998"
        multiline={multi}
        style={[
          s.field,
          { flex: 0 },
          multi && { minHeight: 112, textAlignVertical: 'top', paddingVertical: 14 },
        ]}
        {...props}
      />
    </View>
  )
}
export function Check({ label, value, set }: { label: string; value: boolean; set: (v: boolean) => void }) {
  return (
    <View style={s.row}>
      <Text style={[s.body, { flex: 1 }]}>{label}</Text>
      <Switch accessibilityLabel={label} trackColor={{ true: red }} value={!!value} onValueChange={set} />
    </View>
  )
}
export const Link = ({
  label,
  press,
  active = false,
}: {
  label: string
  press: () => void
  active?: boolean
}) => (
  <Pressable accessibilityRole="button" onPress={press} style={{ paddingVertical: 8 }}>
    <Text style={[s.label, { color: active ? '#ff6178' : '#d0d2df' }]}>{label}</Text>
  </Pressable>
)
export function Load({
  q,
  children,
}: {
  q: UseQueryResult<any, Error>
  children?: (d: any) => React.ReactNode
}) {
  if (q.data === undefined)
    return <Pending query={{ error: q.error?.message, retry: () => void q.refetch() }} />
  return <>{children?.(q.data)}</>
}
export function Byline({ user, when }: { user: any; when?: string }) {
  const { go } = useApp()
  if (!user) return null
  const name = user.name || user.username || 'FlickMate member'
  return (
    <Pressable style={s.row} onPress={() => go('Member', user.id)} accessibilityRole="button">
      {user.image?.startsWith('https://') ? (
        <Image source={{ uri: user.image }} style={{ width: 36, height: 36, borderRadius: 18 }} />
      ) : (
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: '#a62a51',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={s.label}>{name[0].toUpperCase()}</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={s.label}>{name}</Text>
        {!!when && <Text style={s.note}>{new Date(when).toLocaleDateString()}</Text>}
      </View>
    </Pressable>
  )
}
export function SignIn() {
  const { go } = useApp()
  return <Button hot label="Sign in" icon="user" press={() => go('Sign in')} />
}
export function Pager({ page, set, more }: { page: number; set: (p: number) => void; more: boolean }) {
  return page === 1 && !more ? null : (
    <Row>
      {page > 1 && <Button label="Previous" press={() => set(page - 1)} />}
      <Text style={s.note}>Page {page}</Text>
      {more && <Button label="Next" press={() => set(page + 1)} />}
    </Row>
  )
}
export function Confirm({ label, press }: { label: string; press: () => void }) {
  const [ask, set] = useState(false)
  return ask ? (
    <Row>
      <Button
        label={'Confirm ' + label.toLowerCase()}
        hot
        press={() => {
          set(false)
          press()
        }}
      />
      <Link label="Cancel" press={() => set(false)} />
    </Row>
  ) : (
    <Link label={label} press={() => set(true)} />
  )
}
