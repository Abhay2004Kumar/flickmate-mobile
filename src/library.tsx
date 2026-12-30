import { DeviceAlerts } from './notifications'
import { useState } from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import { Button, Chips, Gallery, Pending, styles as s } from './ui'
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
  Pager,
  Confirm,
  format,
  media,
} from './core'
import { keyFor } from './models/catalog'
import type { Title } from './api'
import { useLibrary } from './core'
const statuses: Record<string, string> = {
  want: 'Want to watch',
  watching: 'Watching',
  watched: 'Watched',
  dropped: 'Dropped',
}
const watchlistFilters = ['All', 'Want to watch', 'Watching', 'Dropped']
export function LibraryActions({ item }: { item: Title }) {
  const { user, go } = useApp(),
    { change } = useLibrary(item)
  const [show, S] = useState(false)
  const list = useData(user ? 'watchlist' : null),
    favorites = useData(user ? 'favorites' : null),
    watched = useData(user ? 'watched' : null)
  const find = (q: any) => q.data?.data.find((r: any) => r.id === item.id && r.media_type === item.mediaType)
  const state = find(watched) ? 'watched' : find(list)?.state,
    fav = !!find(favorites)
  if (!user)
    return <Link label="Sign in to track progress and save favorites" press={() => go('Sign in')} active />
  return (
    <Card>
      <Text style={s.label}>My library</Text>
      <Chips
        options={Object.values(statuses)}
        selected={[statuses[state]]}
        pick={(v) =>
          void change(
            v === 'Watched' && state === 'watched'
              ? 'unwatch'
              : Object.keys(statuses).find((k) => statuses[k] === v)!,
          )
        }
      />
      <Row>
        <Button
          label={fav ? 'Favorited' : 'Favorite'}
          icon="heart"
          hot={fav}
          press={() => void change(fav ? 'unfavorite' : 'favorite')}
        />
        <Button label="Collections" icon="folder-plus" press={() => S(!show)} />
      </Row>
      {show && <Collections owner={user.id} item={item} />}
    </Card>
  )
}
export function Library() {
  const [compact, toggle] = useState(false)
  const { guest, user, open, go } = useApp(),
    { send } = useTask()
  const [tab, T] = useState('Watchlist'),
    [filter, F] = useState('All'),
    [query, Q] = useState(''),
    [sort, A] = useState('Newest'),
    [type, Y] = useState('All titles')
  const list = useData(user && tab !== 'Collections' ? tab.toLowerCase() : null)
  const rows: any[] = user ? list.data?.data || [] : guest.items
  const items: Title[] = rows
    .filter((row) => filter === 'All' || statuses[row.state] === filter)
    .sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime())
    .map(media)
    .filter(
      (m) =>
        (type === 'All titles' || (type === 'Movies') === (m.mediaType === 'movie')) &&
        m.title.toLowerCase().includes(query.toLowerCase()),
    )
  if (sort === 'A–Z') items.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'Release year') items.sort((a, b) => Number(b.year || 0) - Number(a.year || 0))
  async function choose() {
    if (!user) return open(items[Math.floor(Math.random() * items.length)])
    const result = await send('random', { keys: items.slice(0, 500).map(keyFor) })
    const choice = items.find(
      (m) => result?.url === '/' + (m.mediaType === 'tv' ? 'tv' : 'movies') + '/' + m.id,
    )
    if (choice) open(choice)
  }
  return (
    <Page title="Watchlist">
      {user ? (
        <Chips
          options={['Watchlist', 'Watched', 'Favorites', 'Collections']}
          pick={(t) => {
            T(t)
            F('All')
          }}
          selected={[tab]}
        />
      ) : (
        <Card>
          <Text style={s.body}>Saved on this device. Sign in to see your synced library.</Text>
          <SignIn />
        </Card>
      )}
      {tab === 'Collections' ? (
        <Collections owner={user?.id} />
      ) : (
        <>
          <Field label="Search your library" value={query} change={Q} placeholder="Title" />
          {user && tab === 'Watchlist' && (
            <Chips options={watchlistFilters} selected={[filter]} pick={F} />
          )}
          <Chips options={['All titles', 'Movies', 'TV shows']} selected={[type]} pick={Y} />
          <Chips options={['Newest', 'Release year', 'A–Z']} selected={[sort]} pick={A} />
          {user && !list.data ? (
            <Load q={list} />
          ) : !user && !guest.ready ? (
            <Pending query={guest} />
          ) : items.length ? (
            <>
              {tab === 'Watchlist' && <Button label="Pick for me" hot icon="shuffle" press={choose} />}
              <Link label={compact ? 'Grid view' : 'List view'} press={() => toggle(!compact)} />
              {compact ? (
                items.map((m) => (
                  <Pressable key={keyFor(m)} style={s.row} onPress={() => open(m)}>
                    {m.posterUrl && (
                      <Image
                        source={{ uri: m.posterUrl }}
                        style={{ width: 70, height: 105, borderRadius: 10 }}
                      />
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={s.label}>{m.title}</Text>
                      <Text style={s.note}>
                        {m.year} · {m.mediaType === 'tv' ? 'Series' : 'Movie'}
                      </Text>
                      <Text numberOfLines={2} style={s.body}>
                        {m.overview}
                      </Text>
                    </View>
                  </Pressable>
                ))
              ) : (
                <Gallery items={items} open={open} />
              )}
            </>
          ) : (
            <>
              <Text style={s.body}>No titles here yet.</Text>
              <Button label="Explore titles" press={() => go('Discover')} />
            </>
          )}
        </>
      )}
    </Page>
  )
}
export function Collections({ owner, item }: { owner?: string; item?: Title }) {
  const { user, go } = useApp(),
    [query, Q] = useState(''),
    [name, N] = useState(''),
    [isPublic, P] = useState(false),
    [page, set] = useState(1)
  const q = useData(
    'collections?' + (owner ? 'owner=' + owner : 'q=' + encodeURIComponent(query)) + '&page=' + page,
  )
  const { send, busy } = useTask()
  return (
    <>
      {owner && owner === user?.id ? (
        <>
          <Field
            label="New collection"
            value={name}
            change={N}
            placeholder="Collection name"
            maxLength={90}
          />
          <Check label="Public collection" value={isPublic} set={P} />
          <Button
            label={item ? 'Create and add title' : 'Create collection'}
            hot
            disabled={busy || !name.trim()}
            press={async () => {
              if (await send('collections', { action: 'create', name, isPublic, key: item && keyFor(item) }))
                N('')
            }}
          />
        </>
      ) : (
        !owner && (
          <Field
            label="Search public collections"
            value={query}
            change={(v) => {
              Q(v)
              set(1)
            }}
          />
        )
      )}
      <Load q={q}>
        {(rows) => (
          <>
            {!rows.length && <Text style={s.note}>No collections found.</Text>}
            {rows.map((c: any) => {
              const added = item && c.mediaKeys.includes(keyFor(item))
              return (
                <Card key={c.id}>
                  <Link active label={c.name} press={() => go('Collection', c.id)} />
                  <Text style={s.note}>
                    {c.mediaKeys.length} titles · {c.isPublic ? 'Public' : 'Private'}
                  </Text>
                  {!owner && <Byline user={c.user} />}
                  {item && (
                    <Button
                      label={added ? 'Remove title' : 'Add title'}
                      press={() =>
                        void send('collections', {
                          id: c.id,
                          action: added ? 'remove' : 'add',
                          key: keyFor(item),
                        })
                      }
                    />
                  )}
                </Card>
              )
            })}
            <Pager page={page} set={set} more={rows.length === 24} />
          </>
        )}
      </Load>
    </>
  )
}
export function Collection({ id }: { id: string }) {
  const q = useData('collections?id=' + id)
  return (
    <Page>
      <Load q={q}>{(c) => <Contents c={c} />}</Load>
    </Page>
  )
}
function Contents({ c }: { c: any }) {
  const { user, open, back } = useApp(),
    { send } = useTask(),
    [name, N] = useState(c.name),
    [isPublic, P] = useState(c.isPublic)
  const own = c.userId === user?.id
  const update = (action: string, extra = {}) => send('collections', { action, id: c.id, ...extra })
  function move(key: string, delta: number) {
    const keys = [...c.mediaKeys],
      i = keys.indexOf(key)
    keys.splice(i, 1)
    keys.splice(i + delta, 0, key)
    void update('order', { keys })
  }
  return (
    <>
      <Text style={s.title}>{c.name}</Text>
      <Byline user={c.user} />
      {own && (
        <Card>
          <Field label="Collection name" value={name} change={N} />
          <Check label="Public collection" value={isPublic} set={P} />
          <Row>
            <Button label="Update" hot press={() => void update('update', { name, isPublic })} />
            <Confirm
              label="Delete collection"
              press={async () => {
                if (await update('delete')) back()
              }}
            />
          </Row>
        </Card>
      )}
      {!c.items.length && <Text style={s.body}>Add titles from their detail pages.</Text>}
      {c.items.map((item: Title, i: number) => (
        <Card key={keyFor(item)}>
          <Link active label={item.title} press={() => open(item)} />
          {own && (
            <Row>
              {i > 0 && <Link label="Move up" press={() => move(keyFor(item), -1)} />}
              {i < c.items.length - 1 && <Link label="Move down" press={() => move(keyFor(item), 1)} />}
              <Link label="Remove" press={() => void update('remove', { key: keyFor(item) })} />
            </Row>
          )}
        </Card>
      ))}
    </>
  )
}
export function Remind({ item, kind, region }: { item: Title; kind: string; region: string }) {
  const { user } = useApp(),
    { send } = useTask(),
    q = useData(user ? 'reminders' : null),
    key = keyFor(item)
  const remove = !!q.data?.some((r: any) => r.mediaKey === key && r.region === region && r.kind === kind)
  return (
    <Button
      label={remove ? 'Remove reminder' : 'Remind me'}
      icon="bell"
      hot={remove}
      press={() => void send('reminders', { key, kind, region, remove })}
    />
  )
}
export function Reminders() {
  const { user, open } = useApp(),
    q = useData(user ? 'reminders' : null)
  return (
    <Page title="Notifications">
      {!!user && <DeviceAlerts />}
      {!user ? (
        <SignIn />
      ) : (
        <Load q={q}>
          {(rows) =>
            rows.length ? (
              rows.map((r: any) => {
                const [type, id] = r.mediaKey.split(':'),
                  item = media({ media_type: type, id: +id, title: r.title })
                return (
                  <Card key={[r.mediaKey, r.region, r.kind].join(':')}>
                    <Text style={s.eyebrow}>
                      {new Date(r.due).toLocaleDateString()} · {r.region} ·{' '}
                      {r.kind.startsWith('ott') ? 'Streaming' : format(r.kind)}
                    </Text>
                    <Link label={r.title} press={() => open(item)} />
                    <Remind item={item} region={r.region} kind={r.kind} />
                  </Card>
                )
              })
            ) : (
              <Text style={s.body}>Follow an upcoming release to see it here.</Text>
            )
          }
        </Load>
      )}
    </Page>
  )
}
