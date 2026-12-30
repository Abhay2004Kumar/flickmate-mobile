import { useState } from 'react'
import { Linking, Platform, View, Text } from 'react-native'
import { isRunningInExpoGo } from 'expo'
import { api } from './api'
import Constants from 'expo-constants'
import { googleDestination, signInLink, validateGoogleStart } from './google'
import { Button, Chips, styles as s } from './ui'
import {
  useApp,
  useData,
  useTask,
  Card,
  Row,
  Field,
  Link,
  Check,
  Page,
  Load,
  Byline,
  SignIn,
  format,
  selectOne,
} from './core'
import { territories } from './models/catalog'

import * as WebBrowser from 'expo-web-browser'
import { MOVIE_GENRES, TV_GENRES } from './models/genres'
if (Platform.OS === 'web' && typeof window !== 'undefined' && /[?&](proof|cancelled)=/.test(window.location.search)) {
  WebBrowser.maybeCompleteAuthSession()
}

export function Auth() {
  const runtime = Platform.OS === 'web' ? 'web' : isRunningInExpoGo() ? 'expo' : 'native'
  const host = runtime === 'web' && typeof window !== 'undefined' ? window.location.origin : Constants.expoConfig?.hostUri
  const returnTo = googleDestination(api, runtime, host)
  const [signingIn, setSigningIn] = useState(false)
  const [join, set] = useState(false),
    [email, E] = useState(''),
    [password, P] = useState(''),
    [name, N] = useState(''),
    [username, U] = useState(''),
    [show, S] = useState(false)
  const { login, notify, go } = useApp(),
    { send, busy } = useTask(),
    config = useData('auth/config')
  async function submit(google = false) {
    try {
      let result
      if (google) {
        setSigningIn(true)
        if (!returnTo) {
          try {
            await Linking.openURL(signInLink)
          } catch {
            notify('Install FlickMate to sign in with Google, or use email here.')
          }
          return
        }
        const start = await send('auth/google/start', { returnTo })
        if (!start?.ticket) return
        if (!validateGoogleStart(start.url, api)) {
          notify('Google sign-in is temporarily unavailable. Please use email for now.')
          return
        }
        const browser = await WebBrowser.openAuthSessionAsync(start.url, returnTo)
        if (browser.type !== 'success') return
        if (browser.url.split('?')[0] !== returnTo) throw new Error('Unexpected Google callback')
        const params = new URL(browser.url).searchParams
        if (params.has('cancelled')) return
        const proof = params.get('proof')
        if (!proof || proof.length !== 43) throw new Error('Missing response')
        result = await send('auth/google/finish', { ticket: start.ticket, proof })
      } else
        result = await send(
          'auth/' + (join ? 'register' : 'login'),
          join ? { email, password, name, username } : { email, password },
        )
      if (result) await login(result)
    } catch {
      notify('Could not complete sign-in on this device.')
    } finally {
      if (google) setSigningIn(false)
    }
  }
  return (
    <Page title={join ? 'Create account' : 'Welcome back'}>
      <Text style={s.body}>Keep your reviews, verdicts and watchlist in sync across FlickMate.</Text>
      <Card>
        {returnTo ? (
          <Button label={signingIn ? 'Signing in…' : 'Continue with Google'} disabled={busy || signingIn || !config.data?.google} press={() => void submit(true)} />
        ) : runtime === 'expo' ? (
          <>
            <Button label="Open FlickMate" disabled={busy || signingIn} press={() => void submit(true)} />
            <Text style={s.note}>Google sign-in continues in the installed FlickMate app. Use email to stay in Expo Go.</Text>
          </>
        ) : (
          <Text style={s.note}>To sign in with Google, open the installed FlickMate app.</Text>
        )}
        {config.error ? <Load q={config} /> : config.data && !config.data.google ? (
          <Text style={s.note}>Google sign-in is currently unavailable. You can still use email.</Text>
        ) : null}
        <Text style={[s.note, { textAlign: 'center' }]}>or use email</Text>
        {join && (
          <>
            <Field label="Name" value={name} change={N} autoComplete="name" />
            <Field label="Username" value={username} change={U} autoCapitalize="none" autoCorrect={false} />
          </>
        )}
        <Field
          label="Email"
          value={email}
          change={E}
          autoComplete="email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Field
          label="Password"
          value={password}
          change={P}
          secureTextEntry={!show}
          autoComplete={join ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          onSubmitEditing={() => void submit()}
        />
        {join && (
          <Row>
            <Link label="Terms" press={() => go('Terms')} />
            <Link label="Privacy" press={() => go('Privacy')} />
          </Row>
        )}
        <Check label="Show password" value={show} set={S} />
        <Button label={join ? 'Create account' : 'Sign in'} hot disabled={busy || signingIn} press={() => void submit()} />
      </Card>
      <Link
        label={join ? 'Already a member? Sign in' : 'New to FlickMate? Create an account'}
        active
        press={() => {
          set(!join)
          P('')
        }}
      />
    </Page>
  )
}
export function Logout() {
  const { login, notify } = useApp(),
    { send, busy } = useTask()
  return (
    <Button
      icon="log-out"
      label="Sign out"
      disabled={busy}
      press={async () => {
        const ok = await send('auth/logout', {})
        await login()
        if (!ok) notify('Signed out on this device. Server session may still be active.')
      }}
    />
  )
}
export function Profile() {
  const { user, go } = useApp(),
    q = useData(user ? 'profile' : null),
    progress = useData(user ? 'user/progress' : null),
    activity = useData(user ? 'user/activity' : null)
  if (!user)
    return (
      <Page title="Profile">
        <SignIn />
      </Page>
    )
  return (
    <Page title="Profile">
      <Load q={q}>
        {({ data: p }) => (
          <Card>
            <Byline user={p} />
            <Text style={s.body}>{p.email}</Text>
            {!!p.bio && <Text style={s.body}>{p.bio}</Text>}
            <Text style={s.note}>
              {[p.location, 'Joined ' + new Date(p.joinedAt).toLocaleDateString()]
                .filter(Boolean)
                .join(' • ')}
            </Text>
            <Row>
              {['moviesWatched', 'showsWatched', 'watchlistCount'].map((k) => (
                <View key={k} style={{ flex: 1 }}>
                  <Text style={s.section}>{p.stats[k]}</Text>
                  <Text style={s.note}>{format(k).replace(' Count', '')}</Text>
                </View>
              ))}
            </Row>
            <Row>
              <Button label="Edit profile" icon="edit" press={() => go('Settings')} />
              <Button label="View profile" press={() => go('Member', p.id)} />
            </Row>
          </Card>
        )}
      </Load>
      <Load q={progress}>
        {({ data: d }) => (
          <Card>
            <Text style={s.eyebrow}>LEVEL {d.points.level}</Text>
            <Text style={s.section}>{d.points.totalPoints} points</Text>
            <Text style={s.body}>
              {[
                d.points.statistics.totalReviews + ' reviews',
                d.points.statistics.totalVerdicts + ' verdicts',
                d.points.statistics.totalQuizzes + ' quizzes',
                d.points.statistics.totalDiscussions + ' discussions',
              ].join(' · ')}
            </Text>
            <Text style={s.label}>Badges earned · {d.badges.earned.length}</Text>
            {d.badges.earned.map((b: any) => (
              <Text key={b.id} style={s.body}>
                {b.name} · {b.description}
              </Text>
            ))}
            {d.badges.progress.map((b: any) => (
              <Text style={s.note} key={b.badge.id}>
                {b.badge.name} · {b.progressText}
              </Text>
            ))}
            <Button label="Explore badges" icon="award" press={() => go('Community', undefined, 'Badges')} />
          </Card>
        )}
      </Load>
      <Text style={s.section}>Recent activity</Text>
      <Load q={activity}>
        {({ data: items }) =>
          items.length ? (
            items.map((a: any, i: number) => (
              <View key={i}>
                <Text style={s.label}>
                  {format(a.type)} {a.title}
                </Text>
                <Text style={s.note}>
                  {[a.verdict, new Date(a.timestamp).toLocaleDateString()].filter(Boolean).join(' · ')}
                </Text>
              </View>
            ))
          ) : (
            <Text style={s.note}>Your activity will appear here.</Text>
          )
        }
      </Load>
      <Logout />
    </Page>
  )
}
export function Settings() {
  const { user } = useApp(),
    q = useData(user ? 'settings' : null)
  return (
    <Page title="Settings">
      {user ? <Load q={q}>{({ data }) => <Preferences original={data} />}</Load> : <SignIn />}
    </Page>
  )
}
function Preferences({ original }: { original: any }) {
  const [data, set] = useState(original),
    [tab, T] = useState('Profile')
  const { send, busy } = useTask(),
    { login, notify } = useApp(),
    [current, C] = useState(''),
    [password, P] = useState('')
  const group = tab.toLowerCase(),
    values = data[group]
  function change(k: string, v: any) {
    set({ ...data, [group]: { ...values, [k]: v } })
  }
  function field(k: string, multi = false) {
    return <Field label={format(k)} value={values[k] || ''} change={(v) => change(k, v)} multi={multi} />
  }
  function choices(k: string, opts: string[]) {
    return (
      <>
        <Text style={s.label}>{format(k)}</Text>
        <Chips options={opts} selected={[values[k]]} pick={(v) => change(k, v)} />
      </>
    )
  }
  return (
    <>
      <Chips
        options={['Profile', 'Preferences', 'Privacy', 'Notifications', 'Password']}
        selected={[tab]}
        pick={T}
      />
      {tab === 'Password' ? (
        <Card>
          <Field label="Current password" secureTextEntry value={current} change={C} />
          <Field label="New password" secureTextEntry value={password} change={P} />
          <Button
            label="Update password"
            hot
            disabled={busy}
            press={async () => {
              const r = await send('auth/change-password', { currentPassword: current, password })
              if (r) {
                await login(r)
                C('')
                P('')
                notify('Password updated. Other mobile sessions signed out.')
              }
            }}
          />
        </Card>
      ) : (
        <>
          {tab === 'Profile' && (
            <Card>
              {field('name')}
              {field('bio', true)}
              {field('location')}
              <Text style={s.note}>{values.email}</Text>
            </Card>
          )}
          {tab === 'Privacy' && (
            <>
              {choices('profileVisibility', ['public', 'friends', 'private'])}
              {choices('watchlistVisibility', ['public', 'friends', 'private'])}
            </>
          )}
          {tab === 'Preferences' && (
            <>
              {choices('region', Object.keys(territories))}
              <Text style={s.note}>{territories[values.region]}</Text>
              {choices('language', ['en', 'hi', 'ta', 'te', 'ml', 'kn', 'bn', 'es', 'fr', 'ja', 'ko'])}
              {choices('preferredQuality', ['sd', 'hd', '4k'])}
              {['favoriteGenres', 'dislikedGenres'].map((k) => (
                <View key={k} style={{ gap: 10 }}>
                  <Text style={s.label}>{format(k)}</Text>
                  <Chips
                    options={[...new Set([...Object.values(MOVIE_GENRES), ...Object.values(TV_GENRES)])]}
                    selected={values[k]}
                    pick={(v) => change(k, selectOne(values[k], v))}
                  />
                </View>
              ))}
            </>
          )}
          {Object.keys(values)
            .filter((k) => typeof values[k] === 'boolean')
            .map((k) => (
              <Check key={k} label={format(k)} value={values[k]} set={(v) => change(k, v)} />
            ))}
          <Button
            hot
            icon="check"
            label="Save changes"
            disabled={busy}
            press={() => void send('settings', data, 'PUT', 'Saved your settings.')}
          />
        </>
      )}
      <Logout />
    </>
  )
}
