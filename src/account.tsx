import { useState } from 'react'
import { View, Text } from 'react-native'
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
import { territories } from '../web/lib/catalog'

import * as WebBrowser from 'expo-web-browser'
import { MOVIE_GENRES, TV_GENRES } from '../web/lib/genres'
export function Auth() {
  const [ticket, setTicket] = useState(''),
    [pin, setPin] = useState('')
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
        const start = await send('auth/google/start', {})
        if (!start) return
        await WebBrowser.openBrowserAsync(start.url)
        setTicket(start.ticket)
        setPin('')
        return
      } else
        result = await send(
          'auth/' + (join ? 'register' : 'login'),
          join ? { email, password, name, username } : { email, password },
        )
      if (result) await login(result)
    } catch {
      notify('Could not complete sign-in on this device.')
    }
  }
  return (
    <Page title={join ? 'Create account' : 'Welcome back'}>
      {ticket !== '' && (
        <Card>
          <Field
            label="Google sign-in code"
            value={pin}
            change={setPin}
            keyboardType="number-pad"
            maxLength={8}
          />
          <Button
            label="Verify code"
            hot
            disabled={busy || pin.length !== 8}
            press={async () => {
              const data = await send('auth/google/finish', { ticket, pin })
              setTicket('')
              if (data) await login(data)
            }}
          />
          <Link label="Cancel" press={() => setTicket('')} />
        </Card>
      )}
      <Text style={s.body}>Keep your reviews, verdicts and watchlist in sync across FlickMate.</Text>
      <Card>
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
        <Button label={join ? 'Create account' : 'Sign in'} hot disabled={busy} press={() => void submit()} />
        {!!config.data?.google && !ticket && (
          <Button label="Continue with Google" press={() => void submit(true)} />
        )}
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
