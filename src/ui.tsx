import { readResponse } from './http'
import { summarize, type Counts } from './models/verdict'
import { api, validApi } from './api'
import { useQueries } from '@tanstack/react-query'
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import Feather from '@expo/vector-icons/Feather'
import { keyFor } from './models/catalog'
import type { Title } from './api'

export const red = '#ff2546'
export const bg = '#090a0e'
export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 58,
  },
  brand: { fontSize: 25, fontWeight: '900', letterSpacing: -1.3, color: '#fff' },
  title: { fontSize: 31, fontWeight: '800', letterSpacing: -1, color: '#fff' },
  section: { fontSize: 21, letterSpacing: -0.6, fontWeight: '700', color: '#fff' },
  label: { fontWeight: '700', fontSize: 14, color: '#fff' },
  body: { color: '#c4c4cf', fontSize: 15, lineHeight: 22 },
  note: { fontSize: 13, color: '#aaaab8', lineHeight: 19 },
  eyebrow: { color: '#ff5268', fontWeight: '800', fontSize: 11, letterSpacing: 2.1 },
  content: { gap: 18, padding: 20, paddingBottom: 32 },
  field: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#191a21',
    borderWidth: 1,
    borderColor: '#2c2d36',
    flex: 1,
    color: '#fff',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#202129',
    paddingHorizontal: 15,
    minHeight: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  hot: { backgroundColor: '#e5193b' },
  poster: {
    width: '100%',
    aspectRatio: 2 / 3,
    backgroundColor: '#1b1c24',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
})
export type IconName = React.ComponentProps<typeof Feather>['name']
export function Button({
  label,
  icon,
  press,
  hot = false,
  disabled = false,
}: {
  label: string
  icon?: IconName
  press: () => void
  hot?: boolean
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={press}
      disabled={disabled}
      style={({ pressed }) => [styles.button, hot && styles.hot, { opacity: pressed || disabled ? 0.58 : 1 }]}
    >
      {icon && <Feather name={icon} size={17} color="white" />}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  )
}
export function Chips({
  options,
  selected,
  pick,
}: {
  options: readonly string[]
  selected: string[]
  pick: (s: string) => void
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
      style={{ flexGrow: 0 }}
    >
      {options.map((label) => {
        const active = selected.includes(label)
        return (
          <Pressable
            key={label}
            onPress={() => pick(label)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.button, { borderRadius: 28, minHeight: 40 }, active && styles.hot]}
          >
            <Text style={[styles.label, !active && { color: '#c5c5d1' }]}>{label}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}
export function Pending({ query }: { query: { error?: string; retry: () => void } }) {
  return (
    <View style={styles.center}>
      {query.error ? (
        <>
          <Text style={styles.body}>{query.error}</Text>
          <Button press={query.retry} label="Retry" icon="refresh-cw" />
        </>
      ) : (
        <ActivityIndicator color={red} />
      )}
    </View>
  )
}
export type Open = (m: Title) => void
export function Gallery({ items, open, rail = false }: { items: Title[]; open: Open; rail?: boolean }) {
  const { width } = useWindowDimensions()
  const available = Math.min(900, width) - 40
  const columns = width >= 740 ? 4 : width >= 490 ? 3 : 2
  const size = rail
    ? Math.min(168, Math.round(width * 0.36))
    : Math.floor((available - 14 * (columns - 1)) / columns)
  const keys = [...new Set(items.map(keyFor))]
  const batches = Array.from({ length: Math.ceil(keys.length / 60) }, (_, i) =>
    keys.slice(i * 60, i * 60 + 60).join(','),
  )
  const results = useQueries({
    queries: batches.map((batch) => ({
      queryKey: ['public', 'verdict?keys=' + batch],
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        if (!validApi) return {}
        const result = await fetch(api + '/api/verdict?keys=' + batch, {
          signal,
          headers: { Accept: 'application/json' },
        })
        return (await readResponse(result)) as Record<string, Counts>
      },
    })),
  })
  const votes: Record<string, Counts> = Object.assign({}, ...results.map((r) => r.data || {}))
  if (!items.length) return <Text style={styles.body}>No matches. Try another title or filter.</Text>
  const cards = [...new Map(items.map((item) => [keyFor(item), item])).values()].map((item) => (
    <Pressable
      accessibilityRole="button"
      key={keyFor(item)}
      accessibilityLabel={item.title}
      onPress={() => open(item)}
      style={({ pressed }) => ({ width: size, opacity: pressed ? 0.7 : 1 })}
    >
      {item.posterUrl ? (
        <Image source={{ uri: item.posterUrl }} style={styles.poster} />
      ) : (
        <View style={styles.poster}>
          <Feather name="film" color="#999" size={32} />
        </View>
      )}
      <Text style={[styles.label, { marginTop: 9 }]} numberOfLines={1}>
        {item.title}
      </Text>
      <Text style={styles.note}>
        {[item.year, item.mediaType === 'movie' ? 'Movie' : 'Series'].filter(Boolean).join('  ·  ')}
      </Text>
      {votes[keyFor(item)] && (
        <Text style={{ fontSize: 12, color: '#5ad6ad', fontWeight: '700' }}>
          {summarize(votes[keyFor(item)]).leader || 'Mixed'}
        </Text>
      )}
      {item.reason && (
        <Text style={styles.note} numberOfLines={3}>
          {item.reason}
        </Text>
      )}
    </Pressable>
  ))
  return rail ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
      {cards}
    </ScrollView>
  ) : (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>{cards}</View>
  )
}
