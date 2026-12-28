import { shelves } from '../web/lib/catalog'
import { useState } from 'react'
import { View, Text, Pressable, ScrollView, Image, Share } from 'react-native'
import { Button, Chips, Gallery, red, styles as s } from './ui'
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
  Pager,
  format,
  selectOne,
} from './core'
import { keyFor, territories } from '../web/lib/catalog'

import { MOVIE_GENRES, TV_GENRES } from '../web/lib/genres'
import { Remind } from './library'
import { type Feature } from './api'
export function Explore({ name, initial }: { name: string; initial?: string }) {
  const { go, open, user } = useApp(),
    tv = name === 'TV Shows',
    search = name === 'Search',
    browse = name === 'Browse'
  const pref = useData(user ? 'streaming?mode=settings' : null)
  const [region, R] = useState(''),
    [term, T] = useState(''),
    [query, Q] = useState(''),
    [page, P] = useState(1),
    [year, Y] = useState(''),
    [genre, G] = useState('All genres'),
    [type, F] = useState(initial || (search ? 'All' : tv ? 'TV Shows' : 'Movies')),
    [sort, S] = useState('Popular'),
    [language, L] = useState('Any language'),
    [country, C] = useState('Any country'),
    [runtime, D] = useState('Any length'),
    [provider, B] = useState('All services')
  const market = region || pref.data?.region || 'IN',
    kind = type === 'TV Shows' ? 'tv' : 'movie',
    people = type === 'People'
  const genres = kind === 'tv' ? TV_GENRES : MOVIE_GENRES
  const providers = useData(browse ? 'providers?type=' + kind + '&region=' + market : null)
  const categories = tv
    ? ['Popular', 'Airing today', 'On the air', 'Top rated']
    : ['Popular', 'Now playing', 'Top rated', 'Upcoming']
  const input: Record<string, any> = {
    page,
    type: type === 'All' ? 'multi' : kind,
    q: query,
    genre: Object.keys(genres).find((k) => genres[+k] === genre),
    year: year.length === 4 ? year : '',
    region: market,
    sort: sort.toLowerCase(),
    language: language.length === 2 ? language : '',
    country: country.length === 2 ? country : '',
    runtime: parseInt(runtime) || '',
    provider: providers.data?.find((p: any) => p.provider_name === provider)?.provider_id,
  }
  const params = Object.entries(input)
    .filter(([, v]) => v)
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
    .join('&')
  const path =
    search || (!browse && !!query)
      ? query
        ? (people ? 'people?' : 'search?') + params
        : null
      : browse
        ? 'discover?' + params
        : (tv ? 'tv' : 'movies') +
          '?category=' +
          sort.toLowerCase().replace(/ /g, '_') +
          '&page=' +
          page +
          '&region=' +
          market
  const q = useData(path)
  function chips(values: string[], active: string, set: (s: string) => void) {
    return (
      <Chips
        options={values}
        selected={[active]}
        pick={(v) => {
          set(v)
          P(1)
        }}
      />
    )
  }
  return (
    <Page title={name}>
      {!browse && (
        <>
          <Field
            label="Search FlickMate"
            value={term}
            change={(v) => {
              T(v)
              if (!v) {
                Q('')
                P(1)
              }
            }}
            placeholder={search ? 'Movies, TV shows or people' : 'Search ' + name.toLowerCase()}
            returnKeyType="search"
            onSubmitEditing={() => {
              Q(term.trim())
              P(1)
            }}
            maxLength={120}
          />
          <Button
            label="Search"
            icon="search"
            hot
            press={() => {
              Q(term.trim())
              P(1)
            }}
          />
        </>
      )}
      {search || browse ? (
        <>
          {chips(search ? ['All', 'Movies', 'TV Shows', 'People'] : ['Movies', 'TV Shows'], type, (v) => {
            F(v)
            G('All genres')
            B('All services')
          })}
          {!people && (
            <>
              {chips(['All genres', ...Object.values(genres)], genre, G)}
              <Field
                label="Release year"
                value={year}
                change={(v) => {
                  Y(v.replace(/\D/g, ''))
                  P(1)
                }}
                maxLength={4}
                keyboardType="numeric"
                placeholder="Any year"
              />
            </>
          )}
          {browse && (
            <>
              {chips(['Popular', 'Latest', 'Top'], sort, S)}
              {chips(
                ['Any language', 'en', 'hi', 'ta', 'te', 'bn', 'kn', 'ml', 'ja', 'ko', 'fr', 'es', 'de'],
                language,
                L,
              )}
              {chips(['Any country', ...Object.keys(territories)], country, C)}
              {chips(['Any length', '60 min', '90 min', '120 min', '150 min', '180 min'], runtime, D)}
              <Text style={s.label}>Streaming in {territories[market]}</Text>
              {chips(Object.keys(territories), market, (v) => {
                R(v)
                B('All services')
              })}
              {chips(
                ['All services', ...new Set<string>((providers.data || []).map((p: any) => p.provider_name))],
                provider,
                B,
              )}
            </>
          )}
        </>
      ) : (
        chips(categories, sort, S)
      )}
      {!browse && <Link label="Browse with more filters" active press={() => go('Browse')} />}
      {path && (
        <Load q={q}>
          {(d) => (
            <>
              {people ? (
                <>
                  {!d.items.length && <Text style={s.body}>No people found.</Text>}
                  {d.items.map((p: any) => (
                    <PersonRow key={p.id} person={p} />
                  ))}
                </>
              ) : (
                <Gallery items={d.items} open={open} />
              )}
              <Pager page={page} set={P} more={page < d.pages} />
            </>
          )}
        </Load>
      )}
    </Page>
  )
}
function PersonRow({ person: p }: { person: any }) {
  const { go } = useApp(),
    url = p.profileUrl || (p.profile_path ? 'https://image.tmdb.org/t/p/w185' + p.profile_path : null)
  return (
    <Pressable style={s.row} accessibilityRole="button" onPress={() => go('Person', String(p.id))}>
      {url && <Image source={{ uri: url }} style={{ width: 52, height: 64, borderRadius: 10 }} />}
      <View style={{ flex: 1 }}>
        <Text style={s.label}>{p.name}</Text>
        <Text style={s.note}>{p.department || p.character || p.job}</Text>
      </View>
    </Pressable>
  )
}
export function Person({ id }: { id: string }) {
  const { open } = useApp(),
    [page, P] = useState(1),
    q = useData('people/' + id + '?page=' + page)
  return (
    <Page>
      <Load q={q}>
        {(d) => (
          <>
            {!!d.profileUrl && (
              <Image source={{ uri: d.profileUrl }} style={{ width: 132, height: 190, borderRadius: 18 }} />
            )}
            <Text style={s.title}>{d.name}</Text>
            <Text style={s.body}>{d.department}</Text>
            <Text style={s.section}>Known for</Text>
            <Gallery items={d.items} open={open} />
            <Pager page={page} set={P} more={page < d.pages} />
          </>
        )}
      </Load>
    </Page>
  )
}
export function Credits({ m }: { m: Feature }) {
  const [crew, C] = useState('Cast'),
    [all, A] = useState(false),
    { notify } = useApp()
  const people = crew === 'Cast' ? m.cast : m.crew
  const origin = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/$/, '')
  const link = origin ? origin + '/' + (m.mediaType === 'tv' ? 'tv' : 'movies') + '/' + m.id : ''
  return (
    <>
      {!!m.rent?.length && (
        <Text style={s.body}>Rent or buy · {m.rent.map((p) => p.provider_name).join(', ')}</Text>
      )}
      {!!m.warnings?.length && <Text style={s.note}>{m.warnings.join(' · ')}</Text>}
      <Text style={s.note}>
        {[
          ...m.languages,
          ...m.countries,
          ...(m.networks || []),
          m.budget ? 'Budget $' + m.budget.toLocaleString() : '',
          m.revenue ? 'Revenue $' + m.revenue.toLocaleString() : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      <Button
        label="Share title"
        icon="share-2"
        press={() =>
          void Share.share({ message: [m.title, link || 'on FlickMate'].join(' ') }).catch(() =>
            notify('Sharing is unavailable here.'),
          )
        }
      />
      {!!m.seasonList?.length && (
        <>
          <Text style={s.section}>Seasons</Text>
          <ScrollView horizontal contentContainerStyle={{ gap: 10 }}>
            {m.seasonList.map((season) => (
              <View key={season.id} style={{ width: 128, gap: 6 }}>
                {!!season.poster_path && (
                  <Image
                    source={{ uri: 'https://image.tmdb.org/t/p/w185' + season.poster_path }}
                    style={s.poster}
                  />
                )}
                <Text style={s.label}>{season.name}</Text>
                <Text style={s.note}>{season.episode_count} episodes</Text>
              </View>
            ))}
          </ScrollView>
        </>
      )}
      <Chips
        options={['Cast', 'Crew']}
        selected={[crew]}
        pick={(v) => {
          C(v)
          A(false)
        }}
      />
      {people.slice(0, all ? undefined : 5).map((p, i) => (
        <PersonRow key={p.id + '-' + i} person={p} />
      ))}
      {people.length > 5 && <Link label={all ? 'Show less' : 'See all'} press={() => A(!all)} />}
    </>
  )
}
export function Streaming({ upcoming }: { upcoming: boolean }) {
  const { user, open } = useApp(),
    { send } = useTask(),
    settings = useData('streaming?mode=settings')
  const [region, R] = useState(''),
    [ids, I] = useState<number[]>(),
    [page, P] = useState(1),
    [month, M] = useState('Next releases')
  const modes: Record<string, string> = upcoming
    ? { 'In theaters': 'theatre', Digital: 'digital', 'TV premieres': 'tv', Streaming: 'ott' }
    : { Movies: 'popular', 'TV Shows': 'shows', 'This week': 'week' }
  const [tab, T] = useState(Object.keys(modes)[0]),
    mode = modes[tab]
  const market = region || settings.data?.region || 'IN',
    services = ids || settings.data?.subscriptions || []
  const providers = useData(
    !upcoming || mode === 'ott'
      ? 'providers?region=' + market + '&type=' + (mode === 'shows' ? 'tv' : 'movie')
      : null,
  )
  const months = Array.from({ length: 12 }, (_, i) => {
    const now = new Date()
    return new Date(Date.UTC(now.getFullYear(), now.getMonth() + i, 1)).toISOString().slice(0, 7)
  })
  const q = useData(
    'streaming?mode=' +
      mode +
      '&market=' +
      market +
      '&page=' +
      page +
      (providers.data && services.length ? '&services=' + services.join(',') : '') +
      (month === 'Next releases' ? '' : '&month=' + month),
  )
  return (
    <Page title={upcoming ? 'Upcoming' : 'Streaming'}>
      <Chips
        options={Object.keys(modes)}
        selected={[tab]}
        pick={(v) => {
          T(v)
          P(1)
        }}
      />
      <Text style={s.label}>{territories[market]}</Text>
      <Chips
        options={Object.keys(territories)}
        selected={[market]}
        pick={(v) => {
          R(v)
          I([])
          P(1)
        }}
      />
      {upcoming && (
        <Chips
          options={['Next releases', ...months]}
          selected={[month]}
          pick={(v) => {
            M(v)
            P(1)
          }}
        />
      )}
      {providers.data && (
        <>
          <ScrollView horizontal contentContainerStyle={{ gap: 9 }} showsHorizontalScrollIndicator={false}>
            {providers.data.map((p: any) => (
              <Pressable
                key={p.provider_id}
                accessibilityRole="checkbox"
                accessibilityLabel={p.provider_name}
                accessibilityState={{ checked: services.includes(p.provider_id) }}
                onPress={() => {
                  I(selectOne<number>(services, p.provider_id))
                  P(1)
                }}
                style={{ alignItems: 'center', gap: 6, width: 78 }}
              >
                <Image
                  source={{ uri: 'https://image.tmdb.org/t/p/w92' + p.logo_path }}
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 14,
                    borderWidth: 3,
                    borderColor: services.includes(p.provider_id) ? red : '#22232b',
                  }}
                />
                <Text numberOfLines={1} style={s.note}>
                  {p.provider_name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Row>
            <Link
              label="All services"
              press={() => {
                I([])
                P(1)
              }}
            />
            {user && (
              <Button
                label="Save services"
                press={() =>
                  void send(
                    'streaming',
                    { market, subscriptions: services },
                    'POST',
                    'Streaming preferences saved.',
                  )
                }
              />
            )}
          </Row>
        </>
      )}
      <Load q={q}>
        {(d) => (
          <>
            {!upcoming ? (
              <Gallery items={d.items} open={open} />
            ) : d.items.length ? (
              d.items.map((m: any) => (
                <Card key={m.scheduleId || keyFor(m)}>
                  <Text style={s.eyebrow}>
                    {m.releaseDate} {m.provider || ''}
                  </Text>
                  <Link label={m.title} active press={() => open(m)} />
                  <Remind item={m} kind={m.scheduleId ? 'ott-' + m.scheduleId : mode} region={market} />
                </Card>
              ))
            ) : (
              <Text style={s.body}>No confirmed releases in this period.</Text>
            )}
            <Pager page={page} set={P} more={page < d.pages} />
          </>
        )}
      </Load>
    </Page>
  )
}
export function Personal() {
  const { user, open, go } = useApp(),
    q = useData(user ? 'personal' : null)
  return (
    <>
      <Row>
        <Button label="Browse" icon="grid" press={() => go('Browse')} />
        <Button label="Pick by mood" icon="zap" press={() => go('Discover', undefined, 'Moods')} />
      </Row>
      {!!q.data?.picks?.length && (
        <>
          <Text style={s.section}>Picked for you</Text>
          <Gallery items={q.data.picks} open={open} rail />
        </>
      )}
      {!!q.data?.related?.length && (
        <>
          <Text style={s.section}>Because you watched {q.data.seed}</Text>
          <Gallery items={q.data.related} open={open} rail />
        </>
      )}
    </>
  )
}

export function FullShelf({ name }: { name: string }) {
  const [page, P] = useState(1),
    q = useData('catalog?name=' + name + '&page=' + page),
    { open } = useApp()
  return (
    <Page title={shelves[name]}>
      <Load q={q}>
        {(d) => (
          <>
            <Gallery items={d.items} open={open} />
            <Pager page={page} set={P} more={d.pages > page} />
          </>
        )}
      </Load>
    </Page>
  )
}
export function Refine({
  fields,
  set,
  region,
  setRegion,
}: {
  fields: Record<string, string>
  set: (f: Record<string, string>) => void
  region: string
  setRegion: (v: string) => void
}) {
  const [advanced, A] = useState(false)
  const providers = useData(
    advanced ? 'providers?region=' + region + '&type=' + (fields.type || 'movie') : null,
  )
  const select = (key: string, label: string, choices: Record<string, string>) => {
    const labels: Record<string, string> = { '': label, ...choices }
    return (
      <Chips
        options={[...new Set([label, ...Object.values(choices)])]}
        selected={[labels[fields[key] || '']]}
        pick={(value) =>
          set({
            ...fields,
            [key]: Object.keys(labels).find((k) => labels[k] === value) || '',
            ...(key === 'type' ? { genre: '', provider: '' } : {}),
          })
        }
      />
    )
  }
  return (
    <>
      <Link
        active
        label={advanced ? 'Hide advanced filters' : 'Advanced filters'}
        press={() => A(!advanced)}
      />
      {advanced && (
        <Card>
          {select('type', 'Any format', { movie: 'Movies', tv: 'TV Shows' })}
          {select(
            'genre',
            'Any genre',
            fields.type === 'tv'
              ? TV_GENRES
              : fields.type === 'movie'
                ? MOVIE_GENRES
                : { ...MOVIE_GENRES, ...TV_GENRES },
          )}
          {select('language', 'Any language', {
            en: 'English',
            hi: 'Hindi',
            ta: 'Tamil',
            te: 'Telugu',
            ml: 'Malayalam',
            kn: 'Kannada',
            bn: 'Bengali',
            es: 'Spanish',
            fr: 'French',
            ja: 'Japanese',
            ko: 'Korean',
            zh: 'Chinese',
          })}
          {select('country', 'Any origin', { ...territories, KR: 'South Korea', CN: 'China' })}
          <Text style={s.label}>Streaming in {territories[region]}</Text>
          <Chips
            options={Object.keys(territories)}
            selected={[region]}
            pick={(v) => {
              setRegion(v)
              set({ ...fields, provider: '' })
            }}
          />
          {select(
            'provider',
            'Any service',
            Object.fromEntries((providers.data || []).map((p: any) => [p.provider_id, p.provider_name])),
          )}
          {Object.entries({
            actor: 'Actor',
            director: 'Director',
            similar: 'Similar to',
            year: 'Release year',
            decade: 'Decade',
            runtime: 'Maximum minutes',
            certificate: 'Certificate',
          }).map(([k, v]) => (
            <Field
              key={k}
              label={v}
              value={fields[k] || ''}
              change={(text) => set({ ...fields, [k]: text })}
              maxLength={k === 'certificate' ? 15 : 80}
              keyboardType={['year', 'decade', 'runtime'].includes(k) ? 'number-pad' : 'default'}
            />
          ))}
          <Check
            label="Hidden gems"
            value={!!fields.hidden}
            set={(v) => set({ ...fields, hidden: v ? 'yes' : '' })}
          />
          <Check
            label="Gentler picks"
            value={!!fields.gentler}
            set={(v) => set({ ...fields, gentler: v ? 'yes' : '' })}
          />
        </Card>
      )}
    </>
  )
}
