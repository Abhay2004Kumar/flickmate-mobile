import { useRef, useState } from 'react'
import { ImageBackground, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Feather from '@expo/vector-icons/Feather'
import { animeGenres, duration, genresFor, shelves, territories } from '../web/lib/catalog'
import { useApi, type Feature, type Title, type Page } from './api'
import { bg, Button, Chips, Gallery, Pending, styles as s, type Open } from './ui'

function Shelf({ name, open }: { name: string; open: Open }) {
  const query = useApi<Page>('/api/catalog?name=' + name)
  return (
    <View style={{ gap: 13 }}>
      <Text style={s.section}>{shelves[name]}</Text>
      {query.data ? <Gallery rail items={query.data.items} open={open} /> : <Pending query={query} />}
    </View>
  )
}
function Banner({ item, children }: { item: Title; children?: React.ReactNode }) {
  const uri = item.backdropUrl || item.posterUrl
  return (
    <ImageBackground
      source={uri ? { uri } : undefined}
      style={{ minHeight: 360, justifyContent: 'flex-end', backgroundColor: '#181820' }}
    >
      <LinearGradient
        colors={['transparent', '#090a0e77', bg]}
        style={{ padding: 20, paddingTop: 152, gap: 10 }}
      >
        <Text style={s.eyebrow}>FLICKMATE / {item.mediaType === 'movie' ? 'MOVIE' : 'SERIES'}</Text>
        <Text style={s.title}>{item.title}</Text>
        <Text style={s.body}>
          {[item.year, ...genresFor(item).slice(0, 3)].filter(Boolean).join('  ·  ')}
        </Text>
        {children}
      </LinearGradient>
    </ImageBackground>
  )
}
export function Home({ open }: { open: Open }) {
  const query = useApi<Page>('/api/catalog?name=week')
  const feature = query.data?.items.find((m) => m.backdropUrl)
  return (
    <ScrollView>
      {feature ? (
        <Banner item={feature}>
          <View style={{ alignSelf: 'flex-start', marginTop: 6 }}>
            <Button label="View details" hot icon="info" press={() => open(feature)} />
          </View>
        </Banner>
      ) : (
        !query.data && <Pending query={query} />
      )}
      <View style={[s.content, { gap: 26 }]}>
        {query.data && (
          <>
            <Text style={s.section}>Trending this week</Text>
            <Gallery rail items={query.data.items} open={open} />
          </>
        )}
        <Shelf name="new" open={open} />
        <Shelf name="tv" open={open} />
        <Shelf name="anime" open={open} />
        <Text style={s.note}>This product uses the TMDB API but is not endorsed or certified by TMDB.</Text>
      </View>
    </ScrollView>
  )
}

const formats = ['All', 'Movies', 'Series']
const genres = ['All genres', ...animeGenres.map((g) => g.name)]
const years = [
  'All years',
  ...Array.from({ length: new Date().getFullYear() - 1898 }, (_, i) =>
    String(new Date().getFullYear() + 1 - i),
  ),
]
const moods = [
  'Happy',
  'Sad',
  'Excited',
  'Relaxed',
  'Adventurous',
  'Romantic',
  'Thrilled',
  'Nostalgic',
  'Curious',
]

export function Browse({ anime, open }: { anime: boolean; open: Open }) {
  const scroll = useRef<ScrollView>(null)
  const [input, setInput] = useState('')
  const [term, setTerm] = useState('')
  const [format, setFormat] = useState('All')
  const [genre, setGenre] = useState(genres[0])
  const [year, setYear] = useState(years[0])
  const [page, setPage] = useState(1)
  const [mode, setMode] = useState('Titles')
  const [selected, setSelected] = useState<string[]>([])
  const [request, setRequest] = useState<string | null>(null)
  const discover = mode === 'Moods'
  const type = format === 'Movies' ? 'movie' : format === 'Series' ? 'tv' : ''
  const filters = {
    type,
    q: term,
    genre: genre === genres[0] ? '' : genre,
    year: year === years[0] ? '' : year,
  }
  const params = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
    .join('&')
  const path = anime ? '/api/catalog?name=anime&' : term ? '/api/search?' : '/api/catalog?name=week&'
  const list = useApi<Page>(discover ? null : path + 'page=' + page + (params ? '&' + params : ''))
  const picks = useApi<{ data: { recommendations: Title[] } }>(
    discover && request ? '/api/recommendations' : null,
    request || undefined,
  )
  function apply() {
    if (discover) setRequest(JSON.stringify({ moods: selected, history: input.trim() ? [input.trim()] : [] }))
    else {
      setTerm(input.trim())
      setPage(1)
    }
  }
  function navigate(position: number) {
    setPage(position)
    scroll.current?.scrollTo({ y: 0, animated: false })
  }
  function reset() {
    setInput('')
    setTerm('')
    setFormat('All')
    setGenre(genres[0])
    setYear(years[0])
    setSelected([])
    setPage(1)
    setRequest(null)
  }
  return (
    <ScrollView ref={scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.title}>{anime ? 'Anime' : 'Discover'}</Text>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={reset}>
          <Text style={s.note}>Reset all</Text>
        </Pressable>
      </View>
      {!anime && (
        <Chips
          options={['Titles', 'Moods']}
          selected={[mode]}
          pick={(v) => {
            setMode(v)
            reset()
          }}
        />
      )}
      {discover && (
        <>
          <Text style={s.section}>What are you in the mood for?</Text>
          <Chips
            options={moods}
            selected={selected}
            pick={(v) => {
              setRequest(null)
              setSelected(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v])
            }}
          />
        </>
      )}
      <View style={s.row}>
        <TextInput
          accessibilityLabel="Search"
          style={s.field}
          value={input}
          maxLength={120}
          placeholderTextColor="#9b9ca8"
          placeholder={
            anime ? 'Search anime' : discover ? 'A comedy under two hours' : 'Search movies and series'
          }
          onChangeText={(v) => {
            setInput(v)
            if (!v) {
              setTerm('')
              setPage(1)
              setRequest(null)
            }
          }}
          returnKeyType="search"
          onSubmitEditing={apply}
        />
        <Button label={discover ? 'Find picks' : 'Search'} press={apply} hot />
      </View>
      {discover ? (
        request ? (
          picks.data ? (
            <Gallery items={picks.data.data.recommendations} open={open} />
          ) : (
            <Pending query={picks} />
          )
        ) : null
      ) : (
        <>
          <Chips
            options={formats}
            selected={[format]}
            pick={(v) => {
              setFormat(v)
              apply()
            }}
          />
          {anime && (
            <>
              <Chips
                options={genres}
                selected={[genre]}
                pick={(v) => {
                  setGenre(v)
                  apply()
                }}
              />
              <Chips
                options={years}
                selected={[year]}
                pick={(v) => {
                  setYear(v)
                  apply()
                }}
              />
            </>
          )}
          {list.data ? (
            <>
              <Gallery items={list.data.items} open={open} />
              {list.data.pages > 1 && (
                <View style={[s.row, { justifyContent: 'space-between' }]}>
                  <Button label="Previous" disabled={page <= 1} press={() => navigate(page - 1)} />
                  <Text style={s.note}>
                    {page} / {list.data.pages}
                  </Text>
                  <Button label="Next" disabled={page >= list.data.pages} press={() => navigate(page + 1)} />
                </View>
              )}
            </>
          ) : (
            <Pending query={list} />
          )}
        </>
      )}
    </ScrollView>
  )
}

export function Details({
  item,
  close,
  toggle,
  saved,
  ready,
  error,
}: {
  item: Title
  close: () => void
  toggle: () => void
  saved: boolean
  ready: boolean
  error: string
}) {
  const q = useApi<Feature>('/api/catalog?name=title&type=' + item.mediaType + '&id=' + item.id)
  const m = q.data
  const [insight, show] = useState(false)
  const info = useApi<{ text: string }>(
    insight ? '/api/insight' : null,
    JSON.stringify({ id: item.id, type: item.mediaType }),
  )
  return (
    <>
      <View style={s.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={close}
          hitSlop={12}
          style={s.row}
        >
          <Feather name="arrow-left" size={22} color="white" />
          <Text style={s.label}>Back</Text>
        </Pressable>
        <Button
          label={saved ? 'Saved' : 'Watchlist'}
          icon={saved ? 'check' : 'plus'}
          press={toggle}
          hot={!saved}
          disabled={!ready}
        />
      </View>
      <ScrollView>
        <Banner item={item} />
        <View style={[s.content, { paddingTop: 0 }]}>
          {!!error && <Text style={s.body}>{error}</Text>}
          {!m ? (
            <Pending query={q} />
          ) : (
            <>
              <Text style={s.note}>
                {[m.certificate, duration(m.runtime), m.seasons && m.seasons + ' seasons', m.status]
                  .filter(Boolean)
                  .join('   ·   ')}
              </Text>
              {!!m.trailer && (
                <Button
                  label="Watch trailer"
                  icon="play"
                  hot
                  press={() => void Linking.openURL('https://www.youtube.com/watch?v=' + m.trailer)}
                />
              )}
              <Text style={s.body}>{m.overview}</Text>
              {!insight ? (
                <Button label="Get a spoiler-free insight" icon="zap" press={() => show(true)} />
              ) : info.data ? (
                <Text style={s.body}>{info.data.text}</Text>
              ) : (
                <Pending query={info} />
              )}
              <Text style={s.section}>Streaming in {territories[m.region] || m.region}</Text>
              <Text style={s.body}>
                {m.providers.map((p) => p.provider_name).join(', ') || 'No subscription listed'}
              </Text>
              {m.watchLink?.startsWith('https://') && (
                <Button
                  label="Where to watch"
                  icon="external-link"
                  press={() => void Linking.openURL(m.watchLink!)}
                />
              )}
            </>
          )}
        </View>
      </ScrollView>
    </>
  )
}
