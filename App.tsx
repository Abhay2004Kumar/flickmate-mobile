import { useState } from 'react'
import { Modal, Pressable, ScrollView, StatusBar, Text, View } from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { keyFor } from './web/lib/catalog'
import { type Title } from './src/api'
import { useWatchlist } from './src/watchlist'
import { Home, Browse, Details } from './src/screens'
import { Button, Gallery, Pending, bg, red, styles as s } from './src/ui'

const tabs = { Home: 'home', Discover: 'compass', Anime: 'star', Watchlist: 'bookmark' } as const
type Tab = keyof typeof tabs
const frame = { flex: 1, width: '100%', maxWidth: 900, alignSelf: 'center', backgroundColor: bg } as const
export default function App() {
  const [tab, setTab] = useState<Tab>('Home')
  const [item, open] = useState<Title | null>(null)
  const saved = useWatchlist()
  return (
    <SafeAreaProvider style={{ backgroundColor: bg }}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={frame}>
        <View style={s.top}>
          <Text accessibilityRole="header" style={s.brand}>
            Flick<Text style={{ color: red }}>Mate</Text>
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search titles"
            onPress={() => setTab('Discover')}
            hitSlop={12}
          >
            <Feather name="search" size={22} color="#fff" />
          </Pressable>
        </View>
        <View style={{ flex: 1 }}>
          {tab === 'Home' ? (
            <Home open={open} />
          ) : tab === 'Watchlist' ? (
            <ScrollView contentContainerStyle={s.content}>
              <Text style={s.title}>Watchlist</Text>
              <Text style={s.note}>Saved on this device</Text>
              {!saved.ready ? (
                <Pending query={saved} />
              ) : saved.items.length ? (
                <Gallery items={saved.items} open={open} />
              ) : (
                <>
                  <Text style={s.body}>Open a movie or series and tap Watchlist to save it here.</Text>
                  <Button label="Explore titles" icon="compass" hot press={() => setTab('Discover')} />
                </>
              )}
            </ScrollView>
          ) : (
            <Browse key={tab} anime={tab === 'Anime'} open={open} />
          )}
        </View>
        <View
          style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#25262e', paddingVertical: 8 }}
        >
          {(Object.keys(tabs) as Tab[]).map((t) => {
            const color = t === tab ? red : '#abb0be'
            return (
              <Pressable
                key={t}
                accessibilityRole="tab"
                accessibilityLabel={t}
                accessibilityState={{ selected: t === tab }}
                onPress={() => setTab(t)}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 49, gap: 4 }}
              >
                <Feather name={tabs[t]} size={21} color={color} />
                <Text style={{ fontWeight: '600', fontSize: 12, color }}>{t}</Text>
              </Pressable>
            )
          })}
        </View>
        <Modal visible={!!item} animationType="slide" onRequestClose={() => open(null)}>
          <SafeAreaProvider style={{ backgroundColor: bg }}>
            <SafeAreaView style={frame}>
              {item && (
                <Details
                  item={item}
                  close={() => open(null)}
                  toggle={() => void saved.toggle(item)}
                  ready={saved.ready}
                  saved={saved.items.some((x) => keyFor(x) === keyFor(item))}
                  error={saved.error}
                />
              )}
            </SafeAreaView>
          </SafeAreaProvider>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}
