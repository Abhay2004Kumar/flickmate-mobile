import { useNotificationLinks } from './src/notifications'
import { useContext, useEffect, useState } from 'react'
import {
  BackHandler,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { Home, Browse, Details } from './src/screens'
import { Auth, Profile, Settings, Logout } from './src/account'
import { Root, Nav, useApp, useLibrary, SignIn, type Route } from './src/core'
import { Library, Collection, Reminders } from './src/library'
import { Community, Discussion, Member, Quiz } from './src/community'
import { FullShelf, Person, Streaming, Explore } from './src/explore'
import { Info } from './src/info'
import { bg, red, styles as s, type IconName } from './src/ui'
import type { Title } from './src/api'
const tabs: Record<string, IconName> = {
  Home: 'home',
  Discover: 'compass',
  Anime: 'star',
  Community: 'users',
  Watchlist: 'bookmark',
}
const sections: Record<string, IconName> = {
  Home: 'home',
  Discover: 'compass',
  Movies: 'film',
  'TV Shows': 'tv',
  Anime: 'star',
  Community: 'users',
  Watchlist: 'bookmark',
  Streaming: 'play-circle',
  Upcoming: 'calendar',
  Profile: 'user',
  Settings: 'settings',
  Help: 'help-circle',
  Contact: 'mail',
  Privacy: 'lock',
  Terms: 'file-text',
}
function Detail({ item }: { item: Title }) {
  const { back } = useApp()
  const saved = useLibrary(item)
  return <Details item={item} close={back} {...saved} />
}
function Screen({ route }: { route: Route }) {
  const { open } = useApp(),
    { name, id, tab, item } = route
  switch (name) {
    case 'Home':
      return <Home open={open} />
    case 'Anime':
    case 'Discover':
      return <Browse initial={tab} anime={name === 'Anime'} open={open} />
    case 'Search':
    case 'Movies':
    case 'TV Shows':
    case 'Browse':
      return <Explore name={name} initial={tab} />
    case 'Shelf':
      return <FullShelf name={id!} />
    case 'Person':
      return <Person id={id!} />
    case 'Upcoming':
    case 'Streaming':
      return <Streaming upcoming={name === 'Upcoming'} />
    case 'Community':
      return <Community initial={tab} />
    case 'Member':
      return <Member id={id!} />
    case 'Discussion':
      return <Discussion id={id!} />
    case 'Quiz':
      return <Quiz id={id!} />
    case 'Watchlist':
      return <Library />
    case 'Collection':
      return <Collection id={id!} />
    case 'Notifications':
      return <Reminders />
    case 'Profile':
      return <Profile />
    case 'Settings':
      return <Settings />
    case 'Sign in':
      return <Auth />
    case 'Title':
      return <Detail item={item!} />
    default:
      return <Info name={name} />
  }
}
function Shell() {
  useNotificationLinks()
  const { user, go, back } = useApp(),
    { route, depth, reset, stack } = useContext(Nav),
    [menu, M] = useState(false)
  const current = route.name
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menu) M(false)
      else if (depth > 1) back()
      else if (current !== 'Home') reset('Home')
      else return false
      return true
    })
    return () => sub.remove()
  }, [menu, current, depth, back, reset])
  useEffect(() => M(false), [route, user?.id])
  function icon(name: IconName, label: string, press: () => void) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={7} onPress={press}>
        <Feather name={name} size={22} color="white" />
      </Pressable>
    )
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={s.top}>
        <View style={s.row}>
          {depth > 1 && current !== 'Title' && icon('arrow-left', 'Back', back)}
          <Pressable accessibilityRole="button" onPress={() => reset('Home')}>
            <Text style={s.brand}>
              Flick<Text style={{ color: red }}>Mate</Text>
            </Text>
          </Pressable>
        </View>
        <View style={[s.row, { gap: 20 }]}>
          {icon('search', 'Search titles', () => go('Search'))}
          {icon('bell', 'Notifications', () => go('Notifications'))}
          {user ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="My profile"
              onPress={() => go('Profile')}
              style={{
                backgroundColor: '#b61d4d',
                height: 32,
                width: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={s.label}>{(user.name || user.email)[0].toUpperCase()}</Text>
            </Pressable>
          ) : (
            icon('user', 'Sign in', () => go('Sign in'))
          )}
          {icon(menu ? 'x' : 'menu', menu ? 'Close menu' : 'Menu', () => M(!menu))}
        </View>
      </View>
      <View style={{ flex: 1 }}>
        {stack.map((r, i) =>
          i < depth - 3 ? null : (
            <View
              key={[r.name, r.id, r.item?.mediaType, r.item?.id, i, r.tab].join('-')}
              style={{ flex: 1, display: i === depth - 1 ? 'flex' : 'none' }}
            >
              <Screen route={r} />
            </View>
          ),
        )}
      </View>
      <View
        style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#25262e', paddingVertical: 8 }}
      >
        {Object.entries(tabs).map(([t, icon]) => {
          const color = current === t ? red : '#abb0be'
          return (
            <Pressable
              key={t}
              accessibilityRole="tab"
              accessibilityLabel={t}
              accessibilityState={{ selected: current === t }}
              onPress={() => reset(t)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48, gap: 4 }}
            >
              <Feather name={icon} size={20} color={color} />
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 11, fontWeight: '600', color }}>
                {t}
              </Text>
            </Pressable>
          )
        })}
      </View>
      {menu && (
        <View
          style={{
            position: 'absolute',
            top: 58,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: '#04050aba',
          }}
        >
          <Pressable
            onPress={() => M(false)}
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          />
          <ScrollView
            style={{
              alignSelf: 'flex-end',
              width: '86%',
              maxWidth: 350,
              marginRight: 12,
              marginBottom: 12,
              borderRadius: 20,
              borderColor: '#30303a',
              borderWidth: 1,
              backgroundColor: '#13141b',
            }}
            contentContainerStyle={{ padding: 14, gap: 3 }}
          >
            {Object.entries(sections).map(([name, image]) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={name}
                onPress={() => {
                  M(false)
                  go(name)
                }}
                style={[
                  s.row,
                  {
                    padding: 13,
                    borderRadius: 12,
                    backgroundColor: current === name ? '#391725' : 'transparent',
                  },
                ]}
              >
                <Feather name={image} color={current === name ? red : '#c4c5d2'} size={18} />
                <Text style={s.label}>{name}</Text>
              </Pressable>
            ))}
            {user ? <Logout /> : <SignIn />}
          </ScrollView>
        </View>
      )}
    </KeyboardAvoidingView>
  )
}
export default function App() {
  return (
    <SafeAreaProvider style={{ backgroundColor: bg }}>
      <StatusBar barStyle="light-content" />
      <Root>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: bg, width: '100%', alignSelf: 'center', maxWidth: 900 }}
        >
          <Shell />
        </SafeAreaView>
      </Root>
    </SafeAreaProvider>
  )
}
